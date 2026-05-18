# backend/app/main.py
import asyncio
import json
import os
import shutil
import uuid
from datetime import datetime
from functools import lru_cache
from typing import AsyncIterator, Literal

from fastapi import BackgroundTasks, Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.agents.ragchain import classify_intent, resolve_answer_mode, stream_rag_answer
from core.services.document_processor import process_document
from core.memory.session_manager import format_chat_history, get_chat_history, save_chat_message
from core.retrievers.document_retriever import RetrieverPipeline
from core.storage.qdrant_client import QdrantManager
from app.routers import auth, users

app = FastAPI()
app.include_router(auth.router)
app.include_router(users.router)


@app.on_event("startup")
def startup_db():
    from app.db import engine
    from app.models import Base

    Base.metadata.create_all(bind=engine)

    collection = os.getenv("QDRANT_COLLECTION", "rag_documents")
    QdrantManager(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", "6333")),
    ).create_collection(collection)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatStreamRequest(BaseModel):
    question: str
    session_id: str | None = None
    top_k: int = 5
    stream_format: Literal["sse", "text"] = "sse"


class LoginRequest(BaseModel):
    email: str
    password: str


class ChatMessageRequest(BaseModel):
    content: str


def serialize_chat_message(message) -> dict:
    return {
        "role": "user" if message.type == "human" else "assistant",
        "content": message.content,
    }


def get_db():
    from app.db import SessionLocal

    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@lru_cache(maxsize=1)
def get_retriever_pipeline() -> RetrieverPipeline:
    qdrant_manager = QdrantManager(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", "6333")),
    )
    return RetrieverPipeline(
        qdrant_manager=qdrant_manager,
        collection_name=os.getenv("QDRANT_COLLECTION", "rag_documents"),
    )


def sse_event(event: str, data: dict) -> str:
    payload = json.dumps(data, ensure_ascii=False)
    return f"event: {event}\ndata: {payload}\n\n"


async def prepare_chat_turn(question: str, top_k: int = 5) -> tuple[str, str]:
    """Classify intent, optionally retrieve, return (answer_mode, context)."""
    intent = classify_intent(question)
    retrieval_results: list[dict] = []

    if intent != "greeting":
        retriever = get_retriever_pipeline()
        retrieval_results = await asyncio.to_thread(retriever.search, question, top_k)

    answer_mode = resolve_answer_mode(question, intent, retrieval_results)
    context = ""
    if answer_mode == "rag":
        retriever = get_retriever_pipeline()
        context = retriever.format_results(retrieval_results)

    print(
        f"[CHAT] question={question!r} intent={intent} mode={answer_mode} "
        f"retrieved={len(retrieval_results)}"
    )
    return answer_mode, context


async def stream_answer_characters(
    question: str,
    session_id: str,
    top_k: int,
) -> AsyncIterator[str]:
    full_answer = ""

    history_messages = get_chat_history(session_id=session_id, limit=5)
    chat_history = format_chat_history(history_messages)

    answer_mode, context = await prepare_chat_turn(question, top_k)

    async for token in stream_rag_answer(
        question=question,
        context=context,
        chat_history=chat_history,
        mode=answer_mode,
    ):
        full_answer += token
        for character in token:
            yield character
            await asyncio.sleep(0)

    save_chat_message(
        session_id=session_id,
        user_message=question,
        ai_message=full_answer,
    )


UPLOAD_DIR = os.getenv("UPLOAD_DIR", "temp_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.post("/api/v1/chat/stream")
async def stream_chat(payload: ChatStreamRequest):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question must not be empty.")

    session_id = payload.session_id or str(uuid.uuid4())
    top_k = max(1, min(payload.top_k, 10))

    async def sse_event_generator():
        try:
            yield sse_event("session", {"session_id": session_id})
            async for character in stream_answer_characters(
                question=question,
                session_id=session_id,
                top_k=top_k,
            ):
                yield sse_event("token", {"content": character})
            yield sse_event("done", {"session_id": session_id})
        except Exception as exc:
            yield sse_event("error", {"message": str(exc)})

    async def text_event_generator():
        try:
            async for character in stream_answer_characters(
                question=question,
                session_id=session_id,
                top_k=top_k,
            ):
                yield character
        except Exception as exc:
            yield f"\n[ERROR] {exc}\n"

    if payload.stream_format == "text":
        return StreamingResponse(
            text_event_generator(),
            media_type="text/plain; charset=utf-8",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Chat-Session-Id": session_id,
                "X-Accel-Buffering": "no",
            },
        )

    return StreamingResponse(
        sse_event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Chat-Session-Id": session_id,
            "X-Accel-Buffering": "no",
        },
    )


@app.get("/api/v1/chat/{session_id}/history")
async def read_chat_history(session_id: str, limit: int = Query(default=10, ge=1, le=50)):
    messages = get_chat_history(session_id=session_id, limit=limit)
    return {
        "session_id": session_id,
        "messages": [serialize_chat_message(message) for message in messages],
    }


def _enqueue_document_processing(
    background_tasks: BackgroundTasks,
    document_id: str,
    temp_file_path: str,
    filename: str,
    storage_key: str,
) -> None:
    processing_mode = os.getenv("DOCUMENT_PROCESSING_MODE", "auto").lower()

    if processing_mode in {"background", "sync"}:
        background_tasks.add_task(
            process_document, document_id, temp_file_path, filename, storage_key
        )
        return

    use_celery = os.getenv("USE_CELERY", "false").lower() == "true"
    if use_celery or processing_mode == "celery":
        from app.worker import process_document_task

        try:
            process_document_task.delay(
                document_id, temp_file_path, filename, storage_key
            )
            return
        except Exception as exc:
            print(f"Celery unavailable ({exc}), falling back to in-process processing.")

    background_tasks.add_task(
        process_document, document_id, temp_file_path, filename, storage_key
    )


@app.post("/api/v1/documents/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    from app.models import DocumentRecord
    from core.storage.minio_client import get_storage

    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename is required.")

    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Chỉ hỗ trợ tệp PDF.")

    try:
        doc_id = str(uuid.uuid4())
        storage_key = f"{doc_id}_{file.filename}"
        temp_file_path = os.path.join(UPLOAD_DIR, storage_key)

        with open(temp_file_path, "wb+") as file_object:
            shutil.copyfileobj(file.file, file_object)

        file.file.seek(0)

        minio_storage = get_storage()
        uploaded = await minio_storage.upload_file(file.file, storage_key)
        if not uploaded:
            raise HTTPException(status_code=500, detail="Không thể lưu file lên MinIO.")

        new_doc = DocumentRecord(id=doc_id, filename=file.filename, status="processing")
        db.add(new_doc)
        db.commit()

        _enqueue_document_processing(
            background_tasks, doc_id, temp_file_path, file.filename, storage_key
        )

        return {
            "id": doc_id,
            "name": file.filename,
            "status": "processing",
            "message": "File đã được tải lên và đang được AI phân tích ngầm!",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


# @app.post("/api/v1/auth/login")
# async def login(payload: LoginRequest, db: Session = Depends(get_db)):
#     from app.models import User
#     import bcrypt

#     user = db.query(User).filter(User.email == payload.email).first()
#     if not user or not bcrypt.checkpw(payload.password.encode("utf-8"), user.hashed_password.encode("utf-8")):
#         raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng.")

#     return {
#         "token": str(uuid.uuid4()),
#         "user": {
#             "id": user.id,
#             "name": user.username,
#             "email": user.email,
#             "role": user.role,
#         },
#     }




@app.get("/api/v1/chat/{session_id}")
async def read_chat_session(session_id: str):
    messages = get_chat_history(session_id=session_id, limit=50)
    return [serialize_chat_message(message) for message in messages]


@app.post("/api/v1/chat/{session_id}/message")
async def send_chat_message(session_id: str, payload: ChatMessageRequest):
    question = payload.content.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question must not be empty.")

    history_messages = get_chat_history(session_id=session_id, limit=5)
    chat_history = format_chat_history(history_messages)
    answer_mode, context = await prepare_chat_turn(question, 5)

    answer = ""
    async for token in stream_rag_answer(
        question=question,
        context=context,
        chat_history=chat_history,
        mode=answer_mode,
    ):
        answer += token

    save_chat_message(session_id=session_id, user_message=question, ai_message=answer)
    return {
        "id": str(uuid.uuid4()),
        "role": "assistant",
        "content": answer,
        "createdAt": datetime.utcnow().isoformat(),
        "usedRag": answer_mode == "rag",
    }


@app.get("/api/v1/chat/threads")
async def get_chat_threads():
    return []


@app.get("/api/v1/documents")
async def list_documents(db: Session = Depends(get_db)):
    from app.models import DocumentRecord

    docs = db.query(DocumentRecord).order_by(DocumentRecord.created_at.desc()).all()
    return [
        {
            "id": doc.id,
            "name": doc.filename,
            "description": None,
            "sourceUrl": None,
            "size": "0 KB",
            "status": doc.status or "processing",
            "uploadDate": doc.created_at.isoformat() if doc.created_at else "",
        }
        for doc in docs
    ]


@app.delete("/api/v1/documents/{document_id}")
async def delete_document(document_id: str, db: Session = Depends(get_db)):
    from app.models import DocumentRecord
    from core.storage.minio_client import get_storage

    document = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    minio_storage = get_storage()
    await minio_storage.remove_file(f"{document.id}_{document.filename}")
    QdrantManager(host=os.getenv("QDRANT_HOST", "localhost"), port=int(os.getenv("QDRANT_PORT", "6333"))).delete_by_doc_id(
        collection_name=os.getenv("QDRANT_COLLECTION", "rag_documents"),
        doc_id=document_id,
    )

    db.delete(document)
    db.commit()
    return {"message": "Document deleted"}
