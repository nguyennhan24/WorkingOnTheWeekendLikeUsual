# 🔍 Backend Code Review — RAG Ingestion API

## 1. Tổng quan cấu trúc thư mục

```
backend/
├── .env                          # Biến môi trường (MinIO credentials)
├── requirements.txt              # Python dependencies (không pin version)
├── package.json                  # ⚠️ File rỗng, không cần thiết cho Python project
├── test_minio.py                 # Script test MinIO thủ công
├── test_qdrant.py                # Script test Qdrant thủ công
│
├── app/                          # 🟢 FastAPI application layer
│   ├── main.py                   # Entry point, khởi tạo FastAPI, đăng ký router
│   ├── config.py                 # Settings class (os.getenv, hardcoded defaults)
│   ├── db.py                     # SQLAlchemy engine + SessionLocal
│   ├── models.py                 # ORM model: Document (status, object_key, ...)
│   ├── schemas.py                # Pydantic response schemas
│   ├── celery_app.py             # Celery instance configuration
│   ├── tasks.py                  # Celery task: process_document
│   ├── api/
│   │   └── documents.py          # REST endpoints: upload, list, delete
│   └── services/
│       └── document_pipeline.py  # Orchestrates PDF parsing → Qdrant indexing
│
└── core/                         # 🟡 Shared infrastructure / domain logic
    ├── agents/                   # 📁 Rỗng (chỉ có .gitkeep)
    ├── configs/                  # 📁 Rỗng (chỉ có .gitkeep)
    ├── parsers/
    │   ├── pdf_parser.py         # PyMuPDF loader + LangChain text splitter
    │   ├── minimal-document.pdf  # Test PDF file
    │   └── pdflatex-4-pages.pdf  # Test PDF file
    └── storage/
        ├── base.py               # Abstract BaseStorage class
        ├── minio_client.py       # MinIO (via boto3) implementation
        └── qdrant_client.py      # Qdrant vector DB + SentenceTransformer
```

> [!NOTE]
> Dự án là một **RAG Ingestion Pipeline**: nhận file PDF từ người dùng → lưu vào MinIO → parse + chunk text → embedding → lưu vector vào Qdrant. Tất cả xử lý nặng được đẩy sang Celery worker.

---

## 2. Luồng Workflow chính

```mermaid
sequenceDiagram
    participant Client
    participant FastAPI as FastAPI (app/api/documents.py)
    participant DB as PostgreSQL (SQLAlchemy)
    participant MinIO as MinIO (core/storage/minio_client.py)
    participant Redis as Redis (Broker)
    participant Celery as Celery Worker (app/tasks.py)
    participant Pipeline as document_pipeline.py
    participant Parser as pdf_parser.py
    participant Qdrant as Qdrant (core/storage/qdrant_client.py)

    Client->>FastAPI: POST /api/v1/documents/upload (PDF file)
    FastAPI->>FastAPI: Validate file (name, size > 0)
    FastAPI->>MinIO: upload_file_sync(file_stream, object_key)
    MinIO-->>FastAPI: success/fail
    FastAPI->>DB: INSERT Document (status=PROCESSING)
    FastAPI->>Redis: process_document.delay(doc_id, object_key)
    FastAPI-->>Client: 202 Accepted + document info

    Note over Redis,Celery: Asynchronous processing

    Celery->>DB: SELECT Document WHERE id = doc_id
    Celery->>MinIO: download_file(object_key, tmp_path)
    Celery->>Pipeline: index_document_to_qdrant(tmp_path, ...)
    Pipeline->>Parser: process_advance(file_path)
    Parser-->>Pipeline: chunks [{text, metadata}, ...]
    Pipeline->>Qdrant: embed_and_insert(chunks, metadata)
    Qdrant->>Qdrant: SentenceTransformer.encode() → vectors
    Qdrant->>Qdrant: upsert points
    Celery->>DB: UPDATE Document SET status=COMPLETED
    Celery->>Celery: Cleanup temp file
```

### Luồng tóm tắt:
1. **Client upload PDF** → FastAPI validate → lưu vào MinIO → tạo record DB → trả về 202
2. **Celery worker nhận task** → tải file từ MinIO về temp → parse PDF → chunk text → embedding → lưu vào Qdrant → cập nhật DB status
3. **Client list/delete** → truy vấn DB → (delete thì xóa cả file trên MinIO)

---

## 3. Các lỗi tiềm ẩn & vấn đề cần khắc phục

### 🔴 Critical — Lỗi nghiêm trọng, gây crash hoặc sai logic

#### 3.1. `BaseStorage.raise()` không phải là exception
**File:** [base.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/core/storage/base.py#L10)

```python
raise("Dont have upload_file_method")  # ❌ Sai cú pháp
```

`raise(string)` sẽ raise một **string object**, không phải Exception. Đúng phải là:
```python
raise NotImplementedError("Dont have upload_file_method")
```

> [!CAUTION]
> Đây là bug cú pháp Python. Nếu ai đó tạo subclass mà quên implement method, lỗi sẽ rất khó hiểu vì Python sẽ raise `TypeError: exceptions must derive from BaseException` thay vì thông báo rõ ràng.

---

#### 3.2. `get_file_url()` khai báo return `bool` nhưng thực tế return `str`
**File:** [minio_client.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/core/storage/minio_client.py#L75-L87)

```python
async def get_file_url(self, file_name: str) -> bool:  # ❌ return type sai
    ...
    return url       # Trả về string URL
    ...
    return " "       # Trả về string rỗng khi lỗi
```

Return type annotation là `bool` nhưng thực tế return `str`. Cùng lỗi tương tự ở `base.py` line 18.

---

#### 3.3. f-string không format biến trong `upload_file`
**File:** [minio_client.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/core/storage/minio_client.py#L40)

```python
print("Lỗi upload file: {e}")  # ❌ Thiếu prefix 'f'
```

Khi upload lỗi, log sẽ in ra literal string `{e}` thay vì nội dung exception thật. Phải là `f"Lỗi upload file: {e}"`.

---

#### 3.4. Module-level singleton gây crash khi import
**File:** [minio_client.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/core/storage/minio_client.py#L89)

```python
_storage_instance = MinioStorage()  # ← Chạy ngay khi import module
```

Dòng này tạo instance `MinioStorage()` ngay khi module được import. Constructor sẽ gọi `_ensure_bucket_exists()` → connect đến MinIO. **Nếu MinIO chưa sẵn sàng, toàn bộ application sẽ crash ngay lúc import**, kể cả khi chạy unit test hay migration.

---

#### 3.5. `test_minio.py` gọi `async` method mà không `await`
**File:** [test_minio.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/test_minio.py#L14-L17)

```python
success = storage.upload_file(file_stream, file_name)     # ❌ Thiếu await
print("🔗 Link tải:", storage.get_file_url(file_name))     # ❌ Thiếu await
```

Cả `upload_file` và `get_file_url` đều là `async def`. Gọi mà không `await` sẽ chỉ nhận được coroutine object, không phải kết quả thực. `success` sẽ luôn truthy (vì coroutine object != None/False), nên luôn in "Upload thành công" dù file chưa hề được upload.

---

### 🟠 High — Lỗi logic quan trọng, ảnh hưởng đến tính đúng đắn

#### 3.6. `datetime.utcnow()` đã deprecated
**File:** [models.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/models.py#L30-L32)

```python
default=datetime.utcnow          # ⚠️ Deprecated từ Python 3.12
onupdate=datetime.utcnow
```

`datetime.utcnow()` trả về naive datetime (không có timezone info), dễ gây lỗi khi hệ thống ở timezone khác UTC. Nên dùng `datetime.now(timezone.utc)`.

---

#### 3.7. `@app.on_event("startup")` đã deprecated
**File:** [main.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/main.py#L11)

```python
@app.on_event("startup")  # ⚠️ Deprecated trong FastAPI >= 0.103
```

FastAPI khuyến nghị dùng lifespan context manager thay thế:
```python
from contextlib import asynccontextmanager

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield

app = FastAPI(lifespan=lifespan)
```

---

#### 3.8. Thiếu xử lý khi `texts` và `metadata` lệch nhau về số lượng
**File:** [document_pipeline.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/services/document_pipeline.py#L8-L16)

```python
chunks = process_advance(file_path)
texts = [item["text"] for item in chunks if item.get("text")]  # Lọc bỏ chunk rỗng
metadata = []
for item in chunks:     # ← Không lọc, lấy ALL chunks
    ...
    metadata.append(chunk_meta)
```

`texts` lọc bỏ chunk không có text, nhưng `metadata` thì không. Khi truyền vào `embed_and_insert(chunks=texts, metadata=metadata)`, hai list này sẽ **lệch index** → metadata bị map sai chunk, hoặc zip() sẽ cắt ngắn list dài hơn mà không báo lỗi.

---

#### 3.9. Delete document không xóa vectors khỏi Qdrant
**File:** [documents.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/api/documents.py#L78-L89)

```python
def delete_document(document_id: str, db: Session = Depends(get_db)):
    storage.remove_file_sync(document.object_key)  # Xóa file trên MinIO ✅
    db.delete(document)                              # Xóa record DB ✅
    # ❌ KHÔNG xóa vectors đã index trong Qdrant!
```

Khi delete document, chỉ xóa file trên MinIO và record DB, nhưng **vector embeddings vẫn tồn tại trong Qdrant** → dữ liệu "ma" sẽ xuất hiện trong kết quả search.

---

#### 3.10. `Config` class không dùng Pydantic BaseSettings, không load `.env`
**File:** [config.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/config.py)

```python
class Settings:   # ← Plain class, không kế thừa BaseSettings
    minio_endpoint: str = os.getenv("MINIO_ENDPOINT", "http://localhost:9000")
```

- File `.env` tồn tại nhưng **không bao giờ được load** (không có `python-dotenv` hay `pydantic-settings`).
- Các giá trị chỉ đọc từ environment variables thực tế, nếu không set sẽ rơi về default.
- Hardcode password trong default values: `postgres123`, `password123`.

---

#### 3.11. `.env` dùng `MINIO_BUCKET_NAME` nhưng code đọc `MINIO_BUCKET`
**File:** [.env](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/.env) vs [config.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/config.py#L18)

```
# .env
MINIO_BUCKET_NAME=rag-documents     # ← KEY là MINIO_BUCKET_NAME

# config.py
minio_bucket: str = os.getenv("MINIO_BUCKET", "rag-documents")   # ← Đọc MINIO_BUCKET
```

Key name không khớp. Dù kết quả cuối cùng vẫn đúng vì default value trùng, nhưng nếu ai đó sửa `.env` thì giá trị sẽ **không bao giờ** được đọc.

---

### 🟡 Medium — Vấn đề thiết kế và code quality

#### 3.12. Circular dependency tiềm ẩn: `core` → `app`
**Files:** [minio_client.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/core/storage/minio_client.py#L7), [qdrant_client.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/core/storage/qdrant_client.py#L5)

```python
# core/storage/minio_client.py
from app.config import settings    # core → app

# core/storage/qdrant_client.py
from app.config import settings    # core → app

# app/services/document_pipeline.py
from core.parsers.pdf_parser import process_pdf, process_advance   # app → core
```

`core` (infrastructure layer) import ngược lên `app` (application layer) để lấy `settings`. Đây là **vi phạm Dependency Inversion** và tạo circular dependency. `core` nên là independent, nhận config qua constructor parameters.

---

#### 3.13. Mỗi request tạo `MinioStorage()` instance mới
**File:** [documents.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/api/documents.py#L57), [tasks.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/tasks.py#L18)

```python
# documents.py - upload handler
storage = MinioStorage()    # Tạo mới mỗi request

# tasks.py - celery task
storage = MinioStorage()    # Tạo mới mỗi task
```

Mỗi lần tạo `MinioStorage()`, constructor sẽ:
1. Tạo boto3 client mới
2. Gọi `head_bucket()` để kiểm tra bucket tồn tại
3. Có thể gọi `create_bucket()` nếu không tìm thấy

→ **N+1 network calls không cần thiết** cho mỗi request. Nên dùng singleton hoặc dependency injection.

> [!NOTE]
> Mỉa mai là file đã có sẵn `_storage_instance` singleton (line 89) và `get_storage()` function, nhưng không hề được sử dụng ở bất cứ đâu.

---

#### 3.14. SentenceTransformer load mỗi lần tạo `QdrantManager`
**File:** [qdrant_client.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/core/storage/qdrant_client.py#L18-L20)

```python
class QdrantManager:
    def __init__(self, ...):
        self.model = SentenceTransformer('keepitreal/vietnamese-sbert')  # ← Load model ~200MB+
```

`SentenceTransformer` là model ML nặng. Trong `document_pipeline.py`, mỗi lần Celery task gọi `index_document_to_qdrant()` sẽ tạo `QdrantManager()` mới → **load lại model embedding từ đầu**. Rất lãng phí RAM và thời gian.

---

#### 3.15. Không có file size limit cho upload
**File:** [documents.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/api/documents.py#L46-L54)

Chỉ check `size == 0` nhưng không có upper limit. User có thể upload file 10GB → MinIO timeout → server crash. Cần thêm giới hạn hợp lý (ví dụ 50MB).

---

#### 3.16. Không validate file type
**File:** [documents.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/api/documents.py#L46)

Endpoint nhận mọi loại file, nhưng pipeline chỉ xử lý PDF (gọi `process_advance`). Upload file `.xlsx` hay `.docx` sẽ qua được upload nhưng Celery task sẽ lỗi ở bước parse.

---

#### 3.17. Celery task `raise` exception sau khi đã xử lý lỗi
**File:** [tasks.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/tasks.py#L47-L54)

```python
except Exception as exc:
    document.status = DocumentStatus.ERROR
    document.error_message = str(exc)
    db.commit()
    raise       # ← Re-raise exception
```

Sau khi cập nhật DB status thành ERROR, task vẫn `raise` lại exception. Điều này khiến Celery đánh dấu task là FAILURE và (nếu có retry policy) sẽ retry → **xử lý lại document đã bị lỗi**, tạo duplicate entries trong Qdrant.

---

#### 3.18. `schemas.py` field name mismatch với `models.py`
**File:** [schemas.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/schemas.py)

```python
class DocumentResponse(BaseModel):
    size: str           # ← "1.5 MB" (formatted string)
    uploadDate: datetime  # ← camelCase
```

- `size` là string đã format ("1.5 MB"), không phải raw bytes → client không thể sort/filter theo size
- `uploadDate` dùng camelCase (JavaScript convention), nhưng không cấu hình `model_config` với `alias_generator` → không nhất quán nếu có thêm fields khác

---

### 🟢 Low — Gợi ý cải thiện

#### 3.19. `requirements.txt` không pin version

```
qdrant-client
sentence-transformers
fastapi
...
```

Không có version pinning → `pip install` sẽ cài bản mới nhất → có thể break bất cứ lúc nào. Nên dùng `pip freeze` hoặc `pip-tools` để lock versions.

---

#### 3.20. Không có logging framework
Toàn bộ codebase dùng `print()` để log. Nên dùng Python `logging` module để có log levels, formatting, và output destinations phù hợp.

---

#### 3.21. `package.json` rỗng trong Python project
File [package.json](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/package.json) rỗng, không cần thiết. Nên xóa để tránh confuse.

---

#### 3.22. Test files không phải unit tests
`test_minio.py` và `test_qdrant.py` là **script chạy thủ công**, không dùng testing framework nào (pytest, unittest). Không thể chạy trong CI/CD pipeline.

---

#### 3.23. PDF test files nằm trong source code
Hai file PDF test (`minimal-document.pdf`, `pdflatex-4-pages.pdf`) nằm trực tiếp trong `core/parsers/`. Nên chuyển vào folder `tests/fixtures/`.

---

#### 3.24. `.gitignore` rỗng
Cần thêm ít nhất: `__pycache__/`, `*.pyc`, `.env`, `venv/`, `.idea/`, `*.egg-info/`.

---

#### 3.25. Thiếu CORS middleware
**File:** [main.py](file:///d:/Code/GitHub/WorkingOnTheWeekendLikeUsual/backend/app/main.py)

Nếu frontend call từ domain khác sẽ bị blocked. Cần thêm `CORSMiddleware`.

---

## 4. Tổng kết đánh giá

| Hạng mục | Đánh giá | Ghi chú |
|---|---|---|
| **Cấu trúc thư mục** | ⭐⭐⭐ | Phân tách `app`/`core` hợp lý, nhưng `core` import ngược `app` phá vỡ mục đích |
| **Workflow FastAPI → Celery** | ⭐⭐⭐⭐ | Luồng async processing rõ ràng, dùng 202 Accepted đúng cách |
| **Error Handling** | ⭐⭐ | Nhiều chỗ swallow exception, re-raise không hợp lý |
| **Code Quality** | ⭐⭐ | Sai type hints, singleton không dùng, f-string bugs |
| **Security** | ⭐⭐ | Hardcode credentials, không validate file type/size |
| **Performance** | ⭐⭐ | Load ML model mỗi request, tạo client mới liên tục |
| **Testability** | ⭐ | Không có test framework, tight coupling |
| **Production Readiness** | ⭐⭐ | Thiếu CORS, logging, version pinning, .gitignore |

> [!IMPORTANT]
> **Top 3 việc cần làm ngay:**
> 1. Fix circular dependency `core` ↔ `app` — inject settings qua constructor
> 2. Fix `texts` vs `metadata` length mismatch trong `document_pipeline.py`
> 3. Thêm singleton pattern cho `MinioStorage` và `QdrantManager` (đặc biệt là tránh reload SentenceTransformer model mỗi Celery task)
