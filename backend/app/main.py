# backend/app/main.py
from fastapi import FastAPI, UploadFile, File, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import uuid
import os
import shutil

# Import các mảnh ghép
from app.db import SessionLocal, DocumentRecord
from core.storage.minio_client import get_storage
from app.worker import process_document_task

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Tạo thư mục tạm để PyMuPDF của Minh có file vật lý để đọc
os.makedirs("temp_uploads", exist_ok=True)

@app.post("/api/v1/documents/upload")
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        doc_id = str(uuid.uuid4())
        temp_file_path = f"temp_uploads/{doc_id}_{file.filename}"
        
        # 1. Lưu file tạm ra ổ cứng
        with open(temp_file_path, "wb+") as file_object:
            shutil.copyfileobj(file.file, file_object)

        # Reset lại con trỏ file để MinIO đọc được
        file.file.seek(0)

        # 2. GỌI CODE CỦA NHÂN: Upload file lên MinIO
        minio_storage = get_storage()
        await minio_storage.upload_file(file.file, f"{doc_id}_{file.filename}")

        # 3. Lưu thông tin vào DB Postgres (Trạng thái Pending)
        new_doc = DocumentRecord(id=doc_id, filename=file.filename, status="pending")
        db.add(new_doc)
        db.commit()

        # 4. GỌI CELERY: Ném task vào hàng đợi Redis để chạy ngầm
        process_document_task.delay(doc_id, temp_file_path, file.filename)

        # 5. API TRẢ VỀ NGAY LẬP TỨC CHO FRONTEND
        return {
            "id": doc_id,
            "name": file.filename,
            "status": "processing",
            "message": "File đã được tải lên và đang được AI phân tích ngầm!"
        }
    except Exception as e:
        return {"error": str(e)}