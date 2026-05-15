# backend/app/worker.py
from celery import Celery
from app.db import SessionLocal, DocumentRecord
import os

# Import vũ khí của team bạn
from core.parsers.pdf_parser import process_pdf
from core.storage.qdrant_client import QdrantManager

# Khởi tạo Celery kết nối với Redis (dựa trên docker-compose.yml)
celery_app = Celery(
    "rag_worker",
    broker="redis://localhost:6379/0",
    backend="redis://localhost:6379/0"
)

qdrant_db = QdrantManager(host="localhost", port=6333)

@celery_app.task
def process_document_task(document_id: str, file_path: str, filename: str):
    db = SessionLocal()
    doc = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()
    
    if not doc:
        return "Document not found"

    try:
        # Cập nhật trạng thái
        doc.status = "processing"
        db.commit()

        # 1. GỌI CODE CỦA MINH: Băm file PDF thành các chunk
        print(f"Bắt đầu băm file: {filename}")
        chunks_data = process_pdf(file_path)

        for chunk in chunks_data:
            chunk["metadata"]["doc_id"] = document_id
        
        # Tách text và metadata ra để đẩy cho Qdrant
        texts = [chunk["text"] for chunk in chunks_data]
        metadatas = [chunk["metadata"] for chunk in chunks_data]
        
        # 2. GỌI CODE CỦA TRUNG: Nhúng Vector và lưu vào Qdrant
        print(f"Bắt đầu lưu Vector cho {len(texts)} chunks...")
        qdrant_db.embed_and_insert(
            collection_name="rag_documents", 
            chunks=texts, 
            metadata=metadatas
        )

        # 3. Hoàn tất nhiệm vụ
        doc.status = "completed"
        db.commit()
        print(f"Xử lý thành công file: {filename}")

    except Exception as e:
        doc.status = "failed"
        db.commit()
        print(f"Lỗi khi xử lý file: {str(e)}")
    finally:
        db.close()
        # Dọn dẹp file tạm trên ổ cứng sau khi xử lý xong
        if os.path.exists(file_path):
            os.remove(file_path)