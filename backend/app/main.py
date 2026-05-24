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
from core.llm.factory import get_available_models
from core.llm.config import LLMConfig
from core.memory.session_manager import get_chat_history, save_chat_message
from core.retrievers.document_retriever import RetrieverPipeline
from core.services.document_processor import process_document
from core.storage.qdrant_client import QdrantManager
from core.deps import get_current_user
from app.db import Base, engine, get_db
from app.models import User, DocumentRecord, ChatThread, ModelTokenUsage
from app.routers import auth, users

app = FastAPI()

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

app.include_router(auth.router)
app.include_router(users.router)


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


class UserLLMPreferencesRequest(BaseModel):
    preferred_llm_provider: str = "gemini"
    preferred_llm_model: str = "gemini-2.5-flash"


def serialize_chat_message(message) -> dict:
    return {
        "role": "user" if message.type == "human" else "assistant",
        "content": message.content,
    }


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
    provider: str = "gemini",
    model: str = "gemini-flash-latest",
    x_user_id: str | None = None,
    filter_doc_ids: list[str] | None = None,
    db: Session = None,
) -> AsyncIterator[str]:
    history_messages = get_chat_history(session_id=session_id, limit=5)

    retriever = get_retriever_pipeline()
    sources_to_yield = []

    def search_func(query: str) -> str:
        print(f"\n[SEARCH_FUNC] Called with query='{query}'")
        print(f"[SEARCH_FUNC] x_user_id={x_user_id}, filter_doc_ids={filter_doc_ids}")
        if x_user_id and filter_doc_ids is not None and len(filter_doc_ids) == 0:
            print("[SEARCH_FUNC] BLOCKED: empty filter_doc_ids")
            return "Hệ thống hiện chưa có tài liệu nào. Vui lòng liên hệ Admin để tải tài liệu lên trước khi tìm kiếm."
        results = retriever.search(query, top_k=top_k, filter_doc_ids=filter_doc_ids)
        print(f"[SEARCH_FUNC] Results count: {len(results)}")
        if not results:
            return "Không tìm thấy thông tin nào phù hợp trong tài liệu."
        
        for res in results:
            meta = res.get("metadata", {})
            sources_to_yield.append({
                "filename": meta.get("filename", "Unknown"),
                "page": meta.get("page_number", meta.get("page", "N/A")),
                "score": round(res.get("score", 0), 2)
            })
            
        formatted = retriever.format_results(results)
        print(f"[SEARCH_FUNC] Formatted length: {len(formatted)} chars")
        return formatted

    agent = create_rag_agent(search_func, provider=provider, model=model)
    full_answer = ""

    async for item in stream_agent_answer(agent, question, history_messages):
        if sources_to_yield:
            yield {"__sources": sources_to_yield.copy()}
            sources_to_yield.clear()

        if isinstance(item, dict) and "__token_usage" in item:
            token_usage = item["__token_usage"]
            total_tokens = token_usage.get("total_tokens", 0)
            if total_tokens > 0 and db and x_user_id:
                user = db.query(User).filter(User.id == x_user_id).first()
                if user:
                    user.tokens_used = (user.tokens_used or 0) + total_tokens
                
                model_usage = db.query(ModelTokenUsage).filter(ModelTokenUsage.model_name == model).first()
                if not model_usage:
                    model_usage = ModelTokenUsage(model_name=model, tokens_used=0)
                    db.add(model_usage)
                model_usage.tokens_used += total_tokens
                db.commit()
            continue
        
        full_answer += item
        yield item
        await asyncio.sleep(0)

    save_chat_message(
        session_id=session_id,
        user_message=question,
        ai_message=full_answer,
    )


UPLOAD_DIR = os.getenv("UPLOAD_DIR", "temp_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.post("/api/v1/chat/stream")
async def stream_chat(payload: ChatStreamRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question must not be empty.")

    session_id = payload.session_id or str(uuid.uuid4())
    top_k = max(1, min(payload.top_k, 10))

    filter_doc_ids = None
    provider = "gemini"
    model = "gemini-flash-latest"
    x_user_id = None

    if current_user:
        x_user_id = current_user.id
        # All users share the knowledge base. Only search documents that exist and are completed.
        active_docs = db.query(DocumentRecord.id).filter(DocumentRecord.status == "completed").all()
        filter_doc_ids = [doc.id for doc in active_docs]

        provider = current_user.preferred_llm_provider or "gemini"
        model = current_user.preferred_llm_model or "gemini-flash-latest"
            
        thread = db.query(ChatThread).filter(ChatThread.id == session_id).first()
        if not thread:
            words = question.split()
            title = " ".join(words[:5]) + ("..." if len(words) > 5 else "")
            new_thread = ChatThread(id=session_id, user_id=current_user.id, title=title)
            db.add(new_thread)
            db.commit()

    async def sse_event_generator():
        try:
            yield sse_event("session", {"session_id": session_id})
            async for character in stream_answer_characters(
                question=question,
                session_id=session_id,
                top_k=top_k,
                provider=provider,
                model=model,
                x_user_id=x_user_id,
                filter_doc_ids=filter_doc_ids,
                db=db
            ):
                if isinstance(character, dict):
                    if "__sources" in character:
                        yield sse_event("sources", {"sources": character["__sources"]})
                else:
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
                provider=provider,
                model=model,
                x_user_id=x_user_id,
                filter_doc_ids=filter_doc_ids,
                db=db
            ):
                yield sse_event("token", {'content': character})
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


@app.get("/api/v1/models/available")
async def get_available_models_endpoint():
    """Get list of available LLM models by provider."""
    return get_available_models()


@app.get("/api/v1/admin/stats")
async def get_admin_stats(current_user: User = Depends(get_current_user)):
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ admin mới có quyền xem.")
    
    from core.storage.qdrant_client import get_qdrant
    qdrant = get_qdrant()
    stats = qdrant.get_stats()
    return stats


@app.get("/api/v1/admin/models/usage")
async def get_models_usage(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get token usage for all available models (Admin only)"""
    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ admin mới có quyền xem.")
    
    from app.models import ModelTokenUsage
    usage_records = db.query(ModelTokenUsage).all()
    usage_map = {record.model_name: record.tokens_used for record in usage_records}
    
    available = get_available_models()
    result = []
    
    for provider, models in available.items():
        for model in models:
            result.append({
                "id": model,
                "name": model,
                "provider": provider,
                "tokensUsed": usage_map.get(model, 0),
                "status": "Active"
            })
            
    return result


@app.get("/api/v1/users/preferences/llm")
async def get_llm_preferences(current_user: User = Depends(get_current_user)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    return {
        "provider": current_user.preferred_llm_provider or "gemini",
        "model": current_user.preferred_llm_model or "gemini-2.5-flash"
    }


@app.post("/api/v1/users/preferences/llm")
async def update_llm_preferences(
    config: LLMConfig, 
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")

    user = current_user
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    user.preferred_llm_provider = config.provider
    user.preferred_llm_model = config.model
    db.commit()

    return {
        "message": "LLM preferences updated",
        "preferred_llm_provider": user.preferred_llm_provider,
        "preferred_llm_model": user.preferred_llm_model
    }

class UserProfileUpdateRequest(BaseModel):
    display_name: str | None = None
    theme: str | None = None

@app.put("/api/v1/users/me/profile")
async def update_user_profile(
    payload: UserProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")

    if payload.display_name is not None:
        current_user.display_name = payload.display_name
    if payload.theme is not None:
        current_user.theme = payload.theme
        
    db.commit()

    return {
        "message": "Profile updated",
        "user": {
            "id": current_user.id,
            "name": current_user.username,
            "email": current_user.email,
            "role": current_user.role,
            "display_name": current_user.display_name,
            "theme": current_user.theme
        }
    }


@app.post("/api/v1/documents/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from app.models import DocumentRecord
    from core.storage.minio_client import get_storage

    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ admin mới có quyền tải lên tài liệu.")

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

        new_doc = DocumentRecord(id=doc_id, filename=file.filename, status="processing", owner_id=current_user.id, file_size=file_size)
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

@app.get("/api/v1/chat/threads")
async def get_chat_threads(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        return []
    from app.models import ChatThread
    threads = db.query(ChatThread).filter(ChatThread.user_id == current_user.id).order_by(ChatThread.updated_at.desc()).all()
    return [{"id": t.id, "title": t.title, "lastMessage": "Đã xem", "timestamp": t.updated_at.isoformat()} for t in threads]


@app.get("/api/v1/chat/{session_id}")
async def read_chat_session(session_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    from app.models import ChatThread
    thread = db.query(ChatThread).filter(ChatThread.id == session_id, ChatThread.user_id == current_user.id).first()
    if not thread:
        return []
    messages = get_chat_history(session_id=session_id, limit=50)
    return [serialize_chat_message(message) for message in messages]


@app.delete("/api/v1/chat/threads/{session_id}")
async def delete_chat_thread(session_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not current_user:
        raise HTTPException(status_code=401, detail="Unauthorized")
    from app.models import ChatThread
    from core.memory.session_manager import clear_chat_history
    
    thread = db.query(ChatThread).filter(ChatThread.id == session_id, ChatThread.user_id == current_user.id).first()
    if not thread:
        # Thay vì trả về 404 gây lỗi đỏ console trên browser, ta trả về 200 luôn
        # vì mục tiêu cuối cùng là chat đã không còn tồn tại
        return {"message": "Chat thread already deleted or not found"}
        
    # Xóa memory của Langchain Postgres message history
    clear_chat_history(session_id)
    
    db.delete(thread)
    db.commit()
    return {"message": "Chat thread deleted"}


@app.post("/api/v1/chat/{session_id}/message")
async def send_chat_message(session_id: str, payload: ChatMessageRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    question = payload.content.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Question must not be empty.")

    filter_doc_ids = None
    provider = "gemini"
    model = "gemini-flash-latest"
    x_user_id = None

    if current_user:
        x_user_id = current_user.id
        # All users share the knowledge base. Only search documents that exist and are completed.
        active_docs = db.query(DocumentRecord.id).filter(DocumentRecord.status == "completed").all()
        filter_doc_ids = [doc.id for doc in active_docs]

        provider = current_user.preferred_llm_provider or "gemini"
        model = current_user.preferred_llm_model or "gemini-flash-latest"
            
        thread = db.query(ChatThread).filter(ChatThread.id == session_id).first()
        if not thread:
            words = question.split()
            title = " ".join(words[:5]) + ("..." if len(words) > 5 else "")
            new_thread = ChatThread(id=session_id, user_id=current_user.id, title=title)
            db.add(new_thread)
            db.commit()

    history_messages = get_chat_history(session_id=session_id, limit=5)

    retriever = get_retriever_pipeline()
    def search_func(query: str) -> str:
        if x_user_id and filter_doc_ids is not None and len(filter_doc_ids) == 0:
            return "Hệ thống hiện chưa có tài liệu nào. Vui lòng liên hệ Admin để tải tài liệu lên trước khi tìm kiếm."
        results = retriever.search(query, top_k=5, filter_doc_ids=filter_doc_ids)
        if not results:
            return "Không tìm thấy thông tin nào phù hợp trong tài liệu."
        return retriever.format_results(results)

    try:
        agent = create_rag_agent(search_func, provider=provider, model=model)
        answer = ""
        async for item in stream_agent_answer(agent, question, history_messages):
            if isinstance(item, dict) and "__token_usage" in item:
                token_usage = item["__token_usage"]
                total_tokens = token_usage.get("total_tokens", 0)
                if total_tokens > 0 and current_user:
                    user_record = db.query(User).filter(User.id == current_user.id).first()
                    if user_record:
                        user_record.tokens_used = (user_record.tokens_used or 0) + total_tokens
                    
                    model_usage = db.query(ModelTokenUsage).filter(ModelTokenUsage.model_name == model).first()
                    if not model_usage:
                        model_usage = ModelTokenUsage(model_name=model, tokens_used=0)
                        db.add(model_usage)
                    model_usage.tokens_used += total_tokens
                    db.commit()
                continue
            answer += item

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
async def list_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from app.models import DocumentRecord

    query = db.query(DocumentRecord)
    if current_user:
        query = query.filter(DocumentRecord.owner_id == current_user.id)
        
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
async def delete_document(document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from app.models import DocumentRecord
    from core.storage.minio_client import get_storage

    if not current_user or current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ admin mới có quyền xóa tài liệu.")

    document = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if current_user and document.owner_id and document.owner_id != current_user.id:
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
async def cancel_document_processing(document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    from app.models import DocumentRecord
    from core.storage.minio_client import get_storage
    
    document = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")
        
    if current_user and document.owner_id and document.owner_id != current_user.id:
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
