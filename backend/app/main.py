# backend/app/main.py
import asyncio
import json
import os
import shutil
import uuid
from functools import lru_cache
from typing import AsyncIterator, Literal

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from core.agents.ragchain import stream_rag_answer
from core.memory.session_manager import format_chat_history, get_chat_history, save_chat_message
from core.retrievers.document_retriever import RetrieverPipeline
from core.storage.qdrant_client import QdrantManager

from redis import asyncio as aioredis
from fastapi_cache import FastAPICache
from fastapi_cache.backends.redis import RedisBackend
from fastapi_cache.decorator import cache
app = FastAPI()
router = APIRouter()

@app.on_event("startup")
async def startup_redis():
    try:
        redis = aioredis.from_url("redis://redis:6379", encoding="utf8", decode_responses=True)
        FastAPICache.init(RedisBackend(redis), prefix="ouch-cache")
        print("Sổ tay tốc độ Redis đã được kích hoạt!")
    except Exception as e:
        print(f"Không tìm thấy Redis, bỏ qua Cache. Lỗi: {e}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatStreamRequest(BaseModel):
    question: str
    session_id: str | None = None
    top_k: int = 5
    stream_format: Literal["sse", "text"] = "sse"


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
) -> AsyncIterator[str]:
    full_answer = ""

    history_messages = get_chat_history(session_id=session_id, limit=5)
    chat_history = format_chat_history(history_messages)

    retriever = get_retriever_pipeline()
    context = await asyncio.to_thread(retriever.get_context, question, top_k)

    async for token in stream_rag_answer(
        question=question,
        context=context,
        chat_history=chat_history,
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


os.makedirs("temp_uploads", exist_ok=True)


@app.post("/api/v1/chat/stream")
@cache(expire=60) # nhớ câu hỏi AI trong 60 giây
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
@cache(expire=120) # nhớ lịch sử chat này trong 2 phút (120s)
async def read_chat_history(session_id: str, limit: int = Query(default=10, ge=1, le=50)):
    messages = get_chat_history(session_id=session_id, limit=limit)
    return {
        "session_id": session_id,
        "messages": [serialize_chat_message(message) for message in messages],
    }


@app.post("/api/v1/documents/upload")
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    from app.db import DocumentRecord
    from app.worker import process_document_task
    from core.storage.minio_client import get_storage

    try:
        doc_id = str(uuid.uuid4())
        temp_file_path = f"temp_uploads/{doc_id}_{file.filename}"

        with open(temp_file_path, "wb+") as file_object:
            shutil.copyfileobj(file.file, file_object)

        file.file.seek(0)

        minio_storage = get_storage()
        await minio_storage.upload_file(file.file, f"{doc_id}_{file.filename}")

        new_doc = DocumentRecord(id=doc_id, filename=file.filename, status="pending")
        db.add(new_doc)
        db.commit()

        process_document_task.delay(doc_id, temp_file_path, file.filename)

        return {
            "id": doc_id,
            "name": file.filename,
            "status": "processing",
            "message": "File đã được tải lên và đang được AI phân tích ngầm!",
        }
    except Exception as e:
        return {"error": str(e)}
