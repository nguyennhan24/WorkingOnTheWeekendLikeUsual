<!-- <![CDATA[<div align="center"> -->

# ⚡ Life is Good — RAG Intelligence Platform

### *Retrieval-Augmented Generation System for Document Q&A*

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![LangChain](https://img.shields.io/badge/LangChain-1.2-1C3C3C?style=for-the-badge&logo=langchain&logoColor=white)](https://langchain.com)
[![Qdrant](https://img.shields.io/badge/Qdrant-Vector_DB-DC382D?style=for-the-badge)](https://qdrant.tech)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)

*Upload tài liệu PDF → AI tự động phân tích, lưu trữ → Hỏi đáp thông minh bằng tiếng Việt*

---

[Kiến trúc](#-kiến-trúc-hệ-thống) · [Cài đặt](#-hướng-dẫn-cài-đặt) · [API](#-api-endpoints) · [Roadmap](#-roadmap-sprint-4--advanced-rag)

</div>

---

## 📖 Giới thiệu

**Life is Good** là một hệ thống RAG (Retrieval-Augmented Generation) full-stack, cho phép người dùng upload tài liệu PDF, tự động phân tích và lưu trữ dưới dạng vector, sau đó hỏi đáp thông minh dựa trên nội dung tài liệu bằng tiếng Việt.

### Tính năng hiện tại (Sprint 1–3)

| Tính năng | Mô tả | Trạng thái |
|---|---|---|
| 📄 Upload PDF | Upload file PDF qua API, lưu gốc vào MinIO | ✅ Hoàn thành |
| 🔪 Document Parsing | Bóc tách text từ PDF bằng PyMuPDF, chia chunk thông minh | ✅ Hoàn thành |
| 🧠 Vector Embedding | Nhúng chunk thành vector (vietnamese-sbert), lưu vào Qdrant | ✅ Hoàn thành |
| 💬 Streaming Chat | Hỏi đáp real-time với SSE streaming qua Gemini LLM | ✅ Hoàn thành |
| 🗂️ Chat History | Lưu lịch sử hội thoại theo session (SQLite) | ✅ Hoàn thành |
| ⚙️ Background Processing | Xử lý tài liệu ngầm bằng Celery + Redis | ✅ Hoàn thành |
| 🔐 Authentication | Đăng nhập, phân quyền admin/user (Zustand + JWT) | ✅ Hoàn thành |
| 🗄️ Database Migration | Alembic auto-migration cho PostgreSQL | ✅ Hoàn thành |
| 🎨 Frontend UI | Dashboard, Chat Window, Admin Panel (React + TailwindCSS) | ✅ Hoàn thành |

---

## 🏗️ Kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React 19 + Vite)               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────┐   │
│  │  Login   │  │Dashboard │  │Chat Window│  │  Admin Panel  │   │
│  └──────────┘  └──────────┘  └──────────┘  └───────────────┘   │
│        │            │             │               │             │
│        └────────────┴──────┬──────┴───────────────┘             │
│                            │ Axios + SSE                        │
└────────────────────────────┼────────────────────────────────────┘
                             │ HTTP :5173 → :8000
┌────────────────────────────┼────────────────────────────────────┐
│                     BACKEND (FastAPI + Uvicorn)                  │
│                            │                                     │
│  ┌─────────────────────────▼──────────────────────────────┐     │
│  │              API Layer (app/main.py)                     │     │
│  │  POST /api/v1/chat/stream    GET /chat/{id}/history     │     │
│  │  POST /api/v1/documents/upload                          │     │
│  └──────┬──────────────────┬──────────────────┬───────────┘     │
│         │                  │                  │                  │
│  ┌──────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐          │
│  │  RAG Chain  │   │  Retriever  │   │   Worker    │          │
│  │  (Gemini)   │   │  Pipeline   │   │  (Celery)   │          │
│  └──────┬──────┘   └──────┬──────┘   └──────┬──────┘          │
│         │                  │                  │                  │
│  ┌──────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐          │
│  │   Session   │   │   Qdrant    │   │ PDF Parser  │          │
│  │   Manager   │   │   Client    │   │  (PyMuPDF)  │          │
│  └─────────────┘   └─────────────┘   └─────────────┘          │
└─────────────────────────────────────────────────────────────────┘
                             │
┌────────────────────────────┼────────────────────────────────────┐
│                    INFRASTRUCTURE (Docker Compose)               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐          │
│  │  MinIO   │ │  Qdrant  │ │ Postgres │ │  Redis   │          │
│  │  :9000   │ │  :6333   │ │  :5432   │ │  :6379   │          │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘          │
└─────────────────────────────────────────────────────────────────┘
```

---

## 📁 Cấu trúc thư mục

```
WorkingOnTheWeekendLikeUsual/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI endpoints (chat, upload, history)
│   │   ├── models.py            # SQLAlchemy models (User, DocumentRecord)
│   │   ├── db.py                # Database connection setup
│   │   └── worker.py            # Celery task: xử lý PDF ngầm
│   ├── core/
│   │   ├── agents/
│   │   │   └── ragchain.py      # RAG prompt + Gemini LLM streaming
│   │   ├── parsers/
│   │   │   └── pdf_parser.py    # Bóc tách PDF → chunks (PyMuPDF)
│   │   ├── retrievers/
│   │   │   └── document_retriever.py  # Vector search pipeline
│   │   ├── storage/
│   │   │   ├── base.py          # Abstract storage interface
│   │   │   ├── qdrant_client.py # Qdrant vector DB client
│   │   │   └── minio_client.py  # MinIO object storage client
│   │   ├── memory/
│   │   │   └── session_manager.py  # Chat history (SQLite)
│   │   └── configs/             # (Placeholder cho cấu hình)
│   ├── scripts/
│   │   ├── init_admin.py        # Tạo tài khoản admin mặc định
│   │   └── demo_sprint2_stream.py  # CLI demo streaming chat
│   ├── alembic/                 # Database migration
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # Router chính (Login, Dashboard, Chat, Admin)
│   │   ├── main.tsx             # Entry point (BrowserRouter + ReactQuery)
│   │   ├── layout/
│   │   │   └── AppLayout.tsx    # Sidebar + Header layout
│   │   ├── features/
│   │   │   ├── chat/
│   │   │   │   ├── chatdashboard.tsx  # Trang danh sách hội thoại
│   │   │   │   ├── chatwindow.tsx     # Giao diện chat chính
│   │   │   │   └── chatpage.tsx       # Wrapper cho ChatWindow
│   │   │   ├── auth/
│   │   │   │   ├── Login.tsx          # Trang đăng nhập
│   │   │   │   └── ProtectedRoute.tsx # Guard route theo role
│   │   │   └── admin/                 # Upload zone, Knowledge Base
│   │   ├── services/            # API client (Axios + mock fallback)
│   │   ├── hooks/               # React Query hooks (chat, documents, auth)
│   │   ├── store/               # Zustand auth store
│   │   └── types/               # TypeScript interfaces
│   └── package.json
├── docker-compose.yml           # MinIO, Qdrant, Postgres, Redis, pgAdmin
├── data/                        # Docker volume data (gitignored)
└── worker/                      # (Placeholder cho Celery worker riêng)
```

---

## 🛠️ Tech Stack

| Layer | Công nghệ | Vai trò |
|---|---|---|
| **Frontend** | React 19, Vite 8, TailwindCSS 4 | SPA với dark theme, SSE streaming |
| **State Management** | Zustand, TanStack React Query | Auth state + server state caching |
| **Backend** | FastAPI, Uvicorn | REST API + SSE streaming |
| **LLM** | Google Gemini (via LangChain) | Sinh câu trả lời |
| **Embedding** | `keepitreal/vietnamese-sbert` | Nhúng text tiếng Việt → vector |
| **Vector DB** | Qdrant | Lưu trữ & tìm kiếm vector |
| **Object Storage** | MinIO (S3-compatible) | Lưu file PDF gốc |
| **Relational DB** | PostgreSQL 15 + Alembic | User, Document metadata |
| **Chat History** | SQLite (via LangChain) | Lưu lịch sử hội thoại theo session |
| **Task Queue** | Celery + Redis | Xử lý PDF ngầm (background job) |
| **Containerization** | Docker Compose | Orchestrate toàn bộ infrastructure |

---

## 🚀 Hướng dẫn cài đặt

### Yêu cầu hệ thống

- **Docker** & **Docker Compose** (v2+)
- **Python** 3.11+
- **Node.js** 20+ & npm
- **Google API Key** (Gemini)

### 1. Clone repository

```bash
git clone https://github.com/nguyennhan24/WorkingOnTheWeekendLikeUsual.git
cd WorkingOnTheWeekendLikeUsual
```

### 2. Khởi động Infrastructure

```bash
docker compose up -d
```

Các service sẽ sẵn sàng tại:

| Service | URL | Ghi chú |
|---|---|---|
| MinIO Console | http://localhost:9001 | admin / password123 |
| Qdrant Dashboard | http://localhost:6333/dashboard | - |
| PostgreSQL | localhost:5432 | postgres / postgres123 |
| pgAdmin | http://localhost:5050 | admin@admin.com / admin123 |
| Redis | localhost:6379 | - |

### 3. Cài đặt Backend

```bash
cd backend

# Tạo virtual environment
python -m venv venv
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate   # Windows

# Cài đặt dependencies
pip install -r requirements.txt

# Cấu hình environment
cp .env.example .env
# Sửa .env: thêm GOOGLE_API_KEY và DATABASE_URL
```

### 4. Khởi tạo Database

```bash
# Chạy migration
alembic upgrade head

# Tạo tài khoản admin
python scripts/init_admin.py
```

### 5. Chạy Backend

```bash
# Terminal 1: FastAPI server
uvicorn app.main:app --reload --port 8000

# Terminal 2: Celery worker (xử lý PDF ngầm)
celery -A app.worker.celery_app worker --loglevel=info
```

### 6. Cài đặt & chạy Frontend

```bash
cd frontend

npm install

# Tạo file .env
echo "VITE_USE_MOCK=true" > .env   # Dùng mock data để test UI
# echo "VITE_API_URL=http://localhost:8000/api/v1" > .env  # Dùng backend thật

npm run dev
```

Frontend sẽ chạy tại: **http://localhost:5173**

---

## 📡 API Endpoints

### Chat

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/v1/chat/stream` | Hỏi đáp streaming (SSE/text) |
| `GET` | `/api/v1/chat/{session_id}/history` | Lấy lịch sử chat theo session |

**Request body** (`/chat/stream`):
```json
{
  "question": "Nội dung chính của tài liệu là gì?",
  "session_id": "optional-session-id",
  "top_k": 5,
  "stream_format": "sse"
}
```

### Documents

| Method | Endpoint | Mô tả |
|---|---|---|
| `POST` | `/api/v1/documents/upload` | Upload file PDF (multipart/form-data) |

### Demo CLI

```bash
python scripts/demo_sprint2_stream.py "RAG là gì?" --format text
```

---

## 🔍 Đánh giá dự án hiện tại

### ✅ Điểm mạnh

1. **Kiến trúc module rõ ràng** — Tách biệt `agents`, `parsers`, `retrievers`, `storage`, `memory` giúp dễ mở rộng
2. **Streaming hoạt động tốt** — SSE + text streaming cho UX mượt mà
3. **Background processing** — Celery + Redis xử lý PDF không block API
4. **Auth & Role-based access** — Zustand store + ProtectedRoute phân quyền rõ ràng
5. **Vietnamese-first** — Dùng `vietnamese-sbert` cho embedding tiếng Việt

### ⚠️ Các vấn đề cần khắc phục

#### Backend

| # | Vấn đề | File | Mức độ |
|---|---|---|---|
| 1 | `APIRouter` import thiếu trong `main.py` (dòng 23: `router = APIRouter()` nhưng không import, và không được sử dụng) | `app/main.py` | 🔴 Lỗi runtime |
| 2 | `DocumentRecord` import trong worker từ `app.db` nhưng model nằm ở `app.models` | `app/worker.py:3` | 🔴 Lỗi import |
| 3 | `MinioStorage` khởi tạo global (`_storage_instance`) → crash nếu MinIO chưa chạy | `minio_client.py:67` | 🟡 Rủi ro |
| 4 | `QdrantManager` cũng khởi tạo global (`qdrant_db`) → crash tương tự | `qdrant_client.py:88` | 🟡 Rủi ro |
| 5 | `get_file_url()` return type là `bool` nhưng thực tế trả về `str` | `minio_client.py:53` | 🟡 Type sai |
| 6 | `BaseStorage.raise()` dùng sai — nên là `raise NotImplementedError(...)` | `storage/base.py` | 🟡 Logic sai |
| 7 | `datetime.utcnow` deprecated từ Python 3.12+ | `app/models.py` | 🟡 Deprecation |
| 8 | Chat history dùng SQLite file local, không sync khi scale nhiều instance | `session_manager.py` | 🟡 Scale issue |
| 9 | API key lộ trong `.env` đã commit (dù `.gitignore` có `.env`, nhưng git history vẫn giữ) | `backend/.env` | 🔴 Bảo mật |
| 10 | Không có endpoint xóa document (chỉ có `delete_by_doc_id` ở Qdrant nhưng chưa expose API) | `app/main.py` | 🟡 Thiếu tính năng |
| 11 | Upload endpoint trả 200 kể cả khi lỗi (`except` trả `{"error": ...}` thay vì raise HTTPException) | `app/main.py:204` | 🟡 Error handling |
| 12 | `minio_client.py:39` — f-string thiếu `f`: `print("Lỗi upload file: {e}")` | `minio_client.py` | 🟡 Bug nhỏ |

#### Frontend

| # | Vấn đề | File | Mức độ |
|---|---|---|---|
| 1 | Có cả `App.jsx` và `App.tsx` — confusing, `main.tsx` import `App.tsx`, `main.jsx` import `App.jsx` | `src/` | 🟡 Rối cấu trúc |
| 2 | `ChatWindow` dùng mock response (`setTimeout 2000ms`) thay vì gọi API thật | `chatwindow.tsx:72` | 🟡 Chưa tích hợp |
| 3 | `chatService` endpoint không khớp backend (`/chat/threads`, `/chat/{id}` vs backend `/chat/stream`) | `chatService.ts` | 🔴 Không tương thích |
| 4 | Có thư mục `page/` và `pages/` cùng tồn tại — nên gộp | `src/` | 🟡 Rối cấu trúc |
| 5 | Login form hardcode credentials mặc định | `Login.tsx:11-12` | 🟡 Cần dọn |
| 6 | Backend chưa có endpoint `/auth/login` — frontend auth chỉ hoạt động với mock | — | 🔴 Chưa tích hợp |

#### Docker & DevOps

| # | Vấn đề | Mức độ |
|---|---|---|
| 1 | `pgadmin` service bị lỗi indent trong `docker-compose.yml` (nằm lồng trong `redis`) | 🔴 YAML lỗi |
| 2 | Chưa có Dockerfile cho backend và frontend | 🟡 Chưa containerize app |
| 3 | `.gitignore` quá sơ sài — thiếu `__pycache__/`, `*.pyc`, `venv/`, `node_modules/`, `temp_uploads/` | 🟡 Git hygiene |
| 4 | `worker/` directory rỗng (chỉ có `.gitkeep`) — logic worker nằm trong `app/worker.py` | 🟡 Rối cấu trúc |

---

## 🗺️ Roadmap: Sprint 4 — Advanced RAG

> **Mục tiêu**: Khắc phục hoàn toàn các điểm yếu của Naive RAG (lấy nhầm tài liệu, không hiểu bảng biểu, không biết suy luận nhiều bước).

### Dev 1: 🧠 LLM Router & Agentic Reasoning

**Nhiệm vụ**: Biến hệ thống từ "Chỉ biết đọc và trả lời" thành "Biết suy luận và chọn công cụ"

- [ ] Tích hợp **LangGraph** để tạo Agent Router
- [ ] Agent tự nhận diện intent: chào hỏi (không cần RAG) vs câu hỏi tài liệu (cần RAG)
- [ ] Hỗ trợ câu hỏi phức tạp: "So sánh tài liệu A và B" → gọi retriever 2 lần rồi tổng hợp
- [ ] Xử lý multi-step reasoning (suy luận nhiều bước)

**Acceptance Criteria**: Hệ thống trả lời chính xác các câu hỏi đối chiếu, tóm tắt mà Naive RAG trước đó bị hallucination.

---

### Dev 2: 👁️ Hybrid Search & Re-ranking

**Nhiệm vụ**: Tìm đúng tài liệu 100% dù user hỏi từ khóa mập mờ

- [ ] Nâng cấp `RetrieverPipeline` với **Hybrid Search** (BM25 + Vector Search)
- [ ] Lấy Top 15 kết quả từ hybrid search
- [ ] Đưa qua **Re-ranker** (`BAAI/bge-reranker-base` hoặc Cohere Re-rank)
- [ ] Chọn ra Top 5 đoạn xuất sắc nhất cho prompt

**Acceptance Criteria**: Cùng câu hỏi khó, trả về đúng đoạn văn liên quan mà Sprint trước bị trượt.

---

### Dev 3: 🔬 Advanced Parsing & Multimodal

**Nhiệm vụ**: Xử lý tài liệu "xương xẩu" (bảng biểu, hình ảnh)

- [ ] Thay thế PyMuPDF cơ bản bằng **Unstructured.io** hoặc OCR
- [ ] Bóc tách chính xác cấu trúc **Table** (bảng biểu)
- [ ] Xử lý ảnh trong tài liệu: nhúng vector (**CLIP**) hoặc mô tả bằng Vision model (Gemini 1.5 Pro)
- [ ] Giữ nguyên format bảng khi đưa vào context cho LLM

**Acceptance Criteria**: Upload PDF chứa bảng báo cáo tài chính → hỏi số liệu trong bảng → AI trả lời chính xác.

---

### Dev 4: 🚀 API Versioning & Semantic Cache

**Nhiệm vụ**: Đưa RAG xịn vào hệ thống mà không làm hỏng cái cũ

- [ ] Tạo endpoint mới: `POST /api/v2/chat` trỏ vào logic Agent Router (Dev 1)
- [ ] Giữ nguyên `POST /api/v1/chat/stream` cho backward compatibility
- [ ] Triển khai **Semantic Cache** (Redis + Vector) — câu hỏi cùng nghĩa trả kết quả cache (~50ms)
- [ ] Frontend: Nút gạt chuyển đổi "RAG Thường (v1)" ↔ "RAG Nâng cao (v2)"

**Acceptance Criteria**: Frontend có toggle switch chuyển chế độ, semantic cache hoạt động cho câu hỏi tương đồng.

---

## 👥 Team

| Thành viên | Vai trò Sprint hiện tại |
|---|---|
| **Nhân** | RAG Chain, LLM Integration, MinIO Storage |
| **Trung** | Qdrant Vector DB, Retriever Pipeline |
| **Minh** | PDF Parser, Document Processing |
| **Dũng** | Celery Worker, Redis, Background Jobs |

---

## 📜 License

Dự án được phát hành dưới giấy phép [MIT](LICENSE).

---

<div align="center">

*Built with ❤️ by Team OUCH — "Working on the Weekend Like Usual"*

<!-- </div>
]]> -->
