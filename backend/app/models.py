from sqlalchemy import Column, String, DateTime, Integer, ForeignKey
from sqlalchemy.orm import relationship
from .db import Base
from datetime import datetime
import uuid

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String, primary_key=True, default=generate_uuid, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user") # 'admin' or 'user'
    display_name = Column(String, nullable=True)
    theme = Column(String, default="dark")
    created_at = Column(DateTime, default=datetime.utcnow)
    preferred_llm_provider = Column(String, default="gemini")
    preferred_llm_model = Column(String, default="gemini-2.5-flash-lite")
    tokens_used = Column(Integer, default=0)

    documents = relationship("DocumentRecord", back_populates="owner", cascade="all, delete-orphan")
    chat_threads = relationship("ChatThread", back_populates="user", cascade="all, delete-orphan")

class ModelTokenUsage(Base):
    __tablename__ = "model_token_usage"

    model_name = Column(String, primary_key=True, index=True)
    tokens_used = Column(Integer, default=0)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class DocumentRecord(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    status = Column(String, default="pending")
    celery_task_id = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    file_size = Column(Integer, nullable=True)
    
    owner_id = Column(String, ForeignKey("users.id"))
    owner = relationship("User", back_populates="documents")

class ChatThread(Base):
    __tablename__ = "chat_threads"

    id = Column(String, primary_key=True, default=generate_uuid, index=True)
    user_id = Column(String, ForeignKey("users.id"), index=True, nullable=False)
    title = Column(String, default="Cuộc trò chuyện mới")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user = relationship("User", back_populates="chat_threads")