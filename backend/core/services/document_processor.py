import logging
import os
import traceback

from app.db import SessionLocal
from app.models import DocumentRecord
from core.parsers.pdf_parser import process_pdf
from core.storage.minio_client import get_storage
from core.storage.qdrant_client import QdrantManager

logger = logging.getLogger(__name__)

UPLOAD_DIR = os.getenv("UPLOAD_DIR", "temp_uploads")


def _resolve_local_file(file_path: str, storage_key: str | None) -> str:
    """Ensure PDF exists on disk (API and worker may use different containers)."""
    candidates = []
    if file_path:
        candidates.append(file_path)
        if not os.path.isabs(file_path):
            candidates.append(os.path.join("/app", file_path))
            candidates.append(os.path.join(os.getcwd(), file_path))

    for candidate in candidates:
        if candidate and os.path.isfile(candidate):
            return candidate

    if not storage_key:
        raise FileNotFoundError(
            f"PDF not found at {file_path!r} and no MinIO storage_key provided."
        )

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    dest_path = os.path.join(UPLOAD_DIR, os.path.basename(storage_key))
    logger.info("Downloading %s from MinIO to %s", storage_key, dest_path)
    get_storage().download_to_path(storage_key, dest_path)

    if not os.path.isfile(dest_path):
        raise FileNotFoundError(f"Failed to download {storage_key} from MinIO.")

    return dest_path


def process_document(
    document_id: str,
    file_path: str,
    filename: str,
    storage_key: str | None = None,
) -> str:
    """Chunk, embed, and persist a PDF. Used by Celery worker and API fallback."""
    db = SessionLocal()
    doc = db.query(DocumentRecord).filter(DocumentRecord.id == document_id).first()

    if not doc:
        db.close()
        logger.error("Document %s not found in database.", document_id)
        return "not_found"

    collection_name = os.getenv("QDRANT_COLLECTION", "rag_documents")
    local_path = file_path
    resolved_storage_key = storage_key or f"{document_id}_{filename}"

    try:
        doc.status = "processing"
        db.commit()

        qdrant_db = QdrantManager(
            host=os.getenv("QDRANT_HOST", "localhost"),
            port=int(os.getenv("QDRANT_PORT", "6333")),
        )

        local_path = _resolve_local_file(file_path, resolved_storage_key)
        logger.info("Processing document %s from %s", filename, local_path)

        chunks_data = process_pdf(local_path)
        if not chunks_data:
            raise ValueError("PDF has no extractable text.")

        for chunk in chunks_data:
            chunk["metadata"]["doc_id"] = document_id
            chunk["metadata"]["filename"] = filename

        texts = [chunk["text"] for chunk in chunks_data]
        metadatas = [chunk["metadata"] for chunk in chunks_data]

        logger.info("Embedding %s chunks into collection %s", len(texts), collection_name)
        qdrant_db.embed_and_insert(
            collection_name=collection_name,
            chunks=texts,
            metadata=metadatas,
        )

        doc.status = "completed"
        db.commit()
        logger.info("Completed processing: %s", filename)
        return "completed"

    except Exception as e:
        logger.exception("Failed processing %s (path=%s). Reason: %s", filename, local_path, e)
        try:
            db.rollback()
            # Cẩn thận: sau rollback, object 'doc' có thể bị expire, cần gán lại trạng thái an toàn
            doc.status = "failed"
            db.commit()
        except Exception as db_e:
            logger.error("Could not update status to failed in DB: %s", db_e)
        return "failed"

    finally:
        db.close()
        for path in {file_path, local_path}:
            if path and os.path.isfile(path):
                try:
                    os.remove(path)
                except OSError:
                    logger.warning("Could not remove temp file %s", path)
