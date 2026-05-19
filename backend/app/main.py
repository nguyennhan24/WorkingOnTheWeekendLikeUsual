# backend/app/main.py
import asyncio
import json
import os
import shutil
import uuid
from datetime import datetime
from functools import lru_cache
from typing import AsyncIterator, Literal

from fastapi import BackgroundTasks, Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
from contextlib import asynccontextmanager

from core.agents.ragchain import create_rag_agent, stream_agent_answer
from core.memory.session_manager import get_chat_history, save_chat_message
from core.retrievers.document_retriever import RetrieverPipeline
from core.services.document_processor import process_document
from core.storage.qdrant_client import QdrantManager

@asynccontextmanager
async def lifespan(app: FastAPI):
    from app.db import engine
    from app.models import Base

    Base.metadata.create_all(bind=engine)

    collection = os.getenv("QDRANT_COLLECTION", "rag_documents")
    QdrantManager(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", "6333")),
    ).create_collection(collection)
    yield

app = FastAPI(lifespan=lifespan)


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


async def stream_answer_characters(
    question: str,
    session_id: str,
    top_k: int,
    x_user_id: str | None = None,
    filter_doc_ids: list[str] | None = None
) -> AsyncIterator[str]:
    history_messages = get_chat_history(session_id=session_id, limit=5)

    retriever = get_retriever_pipeline()
    
    def search_func(query: str) -> str:
        if x_user_id and filter_doc_ids is not None and len(filter_doc_ids) == 0:
            return "Bạn chưa tải lên tài liệu nào. Vui lòng tải tài liệu lên trước khi tìm kiếm."
        results = retriever.search(query, top_k=top_k, filter_doc_ids=filter_doc_ids)
        if not results:
            return "Không tìm thấy thông tin nào phù hợp trong tài liệu."
        return retriever.format_results(results)
        
    agent = create_rag_agent(search_func)
    full_answer = ""

    async for token in stream_agent_answer(agent, question, history_messages):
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
async def stream_chat(payload: ChatStreamRequest, x_user_id: str | None = Header(None), db: Session = Depends(get_db)):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question must not be empty.")

    session_id = payload.session_id or str(uuid.uuid4())
    top_k = max(1, min(payload.top_k, 10))

    filter_doc_ids = None
    if x_user_id:
        from app.models import DocumentRecord
        user_docs = db.query(DocumentRecord).filter(DocumentRecord.owner_id == x_user_id).all()
        filter_doc_ids = [doc.id for doc in user_docs]

    async def sse_event_generator():
        try:
            yield sse_event("session", {"session_id": session_id})
            async for character in stream_answer_characters(
                question=question,
                session_id=session_id,
                top_k=top_k,
                x_user_id=x_user_id,
                filter_doc_ids=filter_doc_ids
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
                x_user_id=x_user_id,
                filter_doc_ids=filter_doc_ids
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
    db: Session = None,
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
            task = process_document_task.delay(
                document_id, temp_file_path, filename, storage_key
            )
            if db:
                from app.models import DocumentRecord
                doc = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()
                if doc:
                    doc.celery_task_id = task.id
                    db.commit()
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
    x_user_id: str | None = Header(None)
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

        file_size = os.path.getsize(temp_file_path)
        file.file.seek(0)

        minio_storage = get_storage()
        uploaded = await minio_storage.upload_file(file.file, storage_key)
        if not uploaded:
            raise HTTPException(status_code=500, detail="Không thể lưu file lên MinIO.")

        new_doc = DocumentRecord(id=doc_id, filename=file.filename, status="processing", owner_id=x_user_id, file_size=file_size)
        db.add(new_doc)
        db.commit()

        _enqueue_document_processing(
            background_tasks, doc_id, temp_file_path, file.filename, storage_key, db
        )

        return {
            "id": doc_id,
            "name": file.filename,
            "size":file.size,
            "status": "processing",
            "message": "File đã được tải lên và đang được AI phân tích ngầm!",
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e)) from e


@app.post("/api/v1/auth/login")
async def login(payload: LoginRequest, db: Session = Depends(get_db)):
    from app.models import User
    import bcrypt

    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not bcrypt.checkpw(payload.password.encode("utf-8"), user.hashed_password.encode("utf-8")):
        raise HTTPException(status_code=401, detail="Email hoặc mật khẩu không đúng.")

    return {
        "token": str(uuid.uuid4()),
        "user": {
            "id": user.id,
            "name": user.username,
            "email": user.email,
            "role": user.role,
        },
    }


@app.get("/api/v1/chat/threads")
async def get_chat_threads():
    return []


@app.get("/api/v1/chat/{session_id}")
async def read_chat_session(session_id: str):
    messages = get_chat_history(session_id=session_id, limit=50)
    return [serialize_chat_message(message) for message in messages]


@app.post("/api/v1/chat/{session_id}/message")
async def send_chat_message(session_id: str, payload: ChatMessageRequest, x_user_id: str | None = Header(None), db: Session = Depends(get_db)):
    question = payload.content.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question must not be empty.")

    filter_doc_ids = None
    if x_user_id:
        from app.models import DocumentRecord
        user_docs = db.query(DocumentRecord).filter(DocumentRecord.owner_id == x_user_id).all()
        filter_doc_ids = [doc.id for doc in user_docs]

    history_messages = get_chat_history(session_id=session_id, limit=5)
    
    retriever = get_retriever_pipeline()
    def search_func(query: str) -> str:
        if x_user_id and filter_doc_ids is not None and len(filter_doc_ids) == 0:
            return "Bạn chưa tải lên tài liệu nào. Vui lòng tải tài liệu lên trước khi tìm kiếm."
        results = retriever.search(query, top_k=5, filter_doc_ids=filter_doc_ids)
        if not results:
            return "Không tìm thấy thông tin nào phù hợp trong tài liệu."
        return retriever.format_results(results)
        
    try:
        agent = create_rag_agent(search_func)
        answer = ""
        async for token in stream_agent_answer(agent, question, history_messages):
            answer += token

        save_chat_message(session_id=session_id, user_message=question, ai_message=answer)
        return {
            "id": str(uuid.uuid4()),
            "role": "assistant",
            "content": answer,
            "createdAt": datetime.utcnow().isoformat(),
        }
    except Exception as e:
        import traceback
        error_details = traceback.format_exc()
        # Trả về 200 OK nhưng nội dung là thông báo lỗi để hiện thẳng lên UI chat
        return {
            "id": str(uuid.uuid4()),
            "role": "assistant",
            "content": f"Hệ thống gặp lỗi nội bộ:\n```text\n{error_details}\n```",
            "createdAt": datetime.utcnow().isoformat(),
        }


def format_size(size_bytes: int) -> str:
    if size_bytes < 1024:
        return f"{size_bytes} B"
    elif size_bytes < 1024 * 1024:
        return f"{size_bytes / 1024:.1f} KB"
    else:
        return f"{size_bytes / (1024 * 1024):.1f} MB"


@app.get("/api/v1/documents")
async def list_documents(db: Session = Depends(get_db), x_user_id: str | None = Header(None)):
    from app.models import DocumentRecord

    query = db.query(DocumentRecord)
    if x_user_id:
        query = query.filter(DocumentRecord.owner_id == x_user_id)
        
    docs = query.order_by(DocumentRecord.created_at.desc()).all()
    return [
        {
            "id": doc.id,
            "name": doc.filename,
            "description": None,
            "sourceUrl": None,
            "size": format_size(doc.file_size) if getattr(doc, "file_size", None) else "0 KB",
            "status": doc.status or "processing",
            "uploadDate": doc.created_at.isoformat() if doc.created_at else "",
        }
        for doc in docs
    ]


@app.delete("/api/v1/documents/{document_id}")
async def delete_document(document_id: str, db: Session = Depends(get_db), x_user_id: str | None = Header(None)):
    from app.models import DocumentRecord
    from core.storage.minio_client import get_storage

    document = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if x_user_id and document.owner_id and document.owner_id != x_user_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    minio_storage = get_storage()
    await minio_storage.remove_file(f"{document.id}_{document.filename}")
    QdrantManager(host=os.getenv("QDRANT_HOST", "localhost"), port=int(os.getenv("QDRANT_PORT", "6333"))).delete_by_doc_id(
        collection_name=os.getenv("QDRANT_COLLECTION", "rag_documents"),
        doc_id=document_id,
    )

    db.delete(document)
    db.commit()
    return {"message": "Document deleted"}


@app.post("/api/v1/documents/{document_id}/cancel")
async def cancel_document_processing(document_id: str, db: Session = Depends(get_db), x_user_id: str | None = Header(None)):
    from app.models import DocumentRecord
    from core.storage.minio_client import get_storage
    
    document = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if x_user_id and document.owner_id and document.owner_id != x_user_id:
        raise HTTPException(status_code=403, detail="Forbidden")

    # Revoke Celery Task if exists
    if document.celery_task_id:
        try:
            from app.worker import celery_app
            celery_app.control.revoke(document.celery_task_id, terminate=True)
        except Exception as e:
            print(f"Failed to revoke celery task: {e}")

    # Delete from MinIO
    minio_storage = get_storage()
    await minio_storage.remove_file(f"{document.id}_{document.filename}")
    
    # Delete from Qdrant
    QdrantManager(host=os.getenv("QDRANT_HOST", "localhost"), port=int(os.getenv("QDRANT_PORT", "6333"))).delete_by_doc_id(
        collection_name=os.getenv("QDRANT_COLLECTION", "rag_documents"),
        doc_id=document_id,
    )

    # Delete record from Postgres
    db.delete(document)
    db.commit()
    return {"message": "Document processing cancelled and file deleted"}
