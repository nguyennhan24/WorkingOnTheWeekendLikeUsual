# backend/app/worker.py
import os

from celery import Celery

from core.services.document_processor import process_document

redis_url = os.getenv("REDIS_URL", "redis://localhost:6379/0")
celery_app = Celery(
    "rag_worker",
    broker=redis_url,
    backend=redis_url,
)


@celery_app.task
def process_document_task(
    document_id: str,
    file_path: str,
    filename: str,
    storage_key: str | None = None,
):
    return process_document(document_id, file_path, filename, storage_key)
