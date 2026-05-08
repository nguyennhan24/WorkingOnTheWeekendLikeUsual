# backend/app/db.py
from sqlalchemy import create_engine, Column, String, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime
import uuid

# Kết nối tới Postgres dựa trên file docker-compose.yml của bạn
DATABASE_URL = "postgresql://postgres:postgres123@localhost:5432/rag_database"

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class DocumentRecord(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    status = Column(String, default="pending") # pending, processing, completed, failed
    created_at = Column(DateTime, default=datetime.utcnow)

# Tự động tạo bảng nếu chưa có
Base.metadata.create_all(bind=engine)