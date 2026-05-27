<div align="center">
  <h1>🚀 Hệ Thống RAG Đa Phương Thức (Retrieval-Augmented Generation)</h1>
  <p><i>Trợ lý AI phân tích tài liệu nâng cao, hỗ trợ chat streaming và quản lý tài liệu với kiến trúc mở rộng.</i></p>

  ![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
  ![Celery](https://img.shields.io/badge/celery-%2337814A.svg?&style=for-the-badge&logo=celery&logoColor=white)
  ![PostgreSQL](https://img.shields.io/badge/postgresql-4169e1?style=for-the-badge&logo=postgresql&logoColor=white)
  ![Qdrant](https://img.shields.io/badge/Qdrant-f15d74?style=for-the-badge&logo=qdrant&logoColor=white)
  ![MinIO](https://img.shields.io/badge/MinIO-c02026?style=for-the-badge&logo=minio&logoColor=white)
  ![Redis](https://img.shields.io/badge/redis-%23DD0031.svg?style=for-the-badge&logo=redis&logoColor=white)
  <br />
  ![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
  ![TailwindCSS](https://img.shields.io/badge/tailwindcss-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)
  ![Zustand](https://img.shields.io/badge/zustand-%2320232a.svg?style=for-the-badge&logo=react)
  ![Docker](https://img.shields.io/badge/docker-%230db7ed.svg?style=for-the-badge&logo=docker&logoColor=white)
</div>

---

## 1. 📖 Giới thiệu (Introduction)

Dự án này cung cấp một giải pháp hệ thống **RAG (Retrieval-Augmented Generation)** toàn diện, được thiết kế để hỗ trợ xử lý và phân tích tài liệu phức tạp (bao gồm văn bản, bảng biểu, đa phương thức).

**Các tính năng cốt lõi:**
- **Xử lý tài liệu:** Tải lên file PDF, tự động phân tách (chunking) và tạo embedding (vector hóa).
- **Hỗ trợ xử lý nền:** Sử dụng hàng đợi (queue) để đẩy các tác vụ nặng (như xử lý tài liệu) chạy ngầm, không gây nghẽn API.
- **Chat Streaming:** Tương tác với AI thông qua giao diện chat mượt mà, phản hồi theo thời gian thực (streaming).
- **Trang Quản trị (Admin Dashboard):** Giao diện quản lý tài liệu, giám sát tiến trình Ingest và quản lý người dùng.

---

## 2. 🏛️ Kiến trúc (Architecture)

Hệ thống được thiết kế theo mô hình Microservices/Containerized, phân tách rõ ràng trách nhiệm của từng service. 

**Luồng dữ liệu cơ bản:**
```text
[Người dùng/Trình duyệt] 
       │
       ▼
    [Nginx] (Load Balancer / Reverse Proxy / Serve tĩnh)
       │
       ├─► [Frontend] (React/Vite)
       │
       └─► [FastAPI API] (Xử lý request trực tiếp, truy vấn DB, trả kết quả Chat)
               │
               ├─► [PostgreSQL] (Lưu trữ Metadata tài liệu, Lịch sử chat, User)
               ├─► [Qdrant] (Truy xuất Vector Embeddings)
               ├─► [MinIO] (Lưu trữ Object: file PDF/Images)
               │
               └─► [Redis] (Message Broker / Cache)
                     │
                     ▼
              [Celery Worker] (Xử lý ngầm: Chunking, Embedding tài liệu lớn)
                     │
                     └─► [Cập nhật vào Qdrant, MinIO & PostgreSQL]
```

---

## 3. ⚙️ Yêu cầu hệ thống (Prerequisites)

Do toàn bộ hệ thống đã được đóng gói container, bạn chỉ cần cài đặt môi trường cho Docker.

- **Docker:** Phiên bản 24.0+ (hoặc mới nhất).
- **Docker Compose:** Phiên bản V2.
- (Tùy chọn) Node.js và Python 3.10+ nếu muốn chạy hoặc debug thủ công.

---

## 4. 🚀 Hướng dẫn cài đặt và chạy (Installation & Run)

### Bước 1: Clone Source Code
```bash
git clone https://github.com/nguyennhan24/WorkingOnTheWeekendLikeUsual.git
cd WorkingOnTheWeekendLikeUsual
```

### Bước 2: Thiết lập biến môi trường
Môi trường chính để chạy Docker Compose được khai báo thông qua file `.env`. Bạn có thể sao chép từ `.env.example`:

```bash
cp .env.example .env
```
*(Nếu cần thiết lập riêng cho backend, có thể tạo `backend/.env` tùy thuộc theo cấu hình hiện hành của bạn).*

**Bảng tham khảo cấu hình biến môi trường cốt lõi (Docker tự động liên kết các service):**

| Biến | Ý nghĩa / Giá trị mặc định trong Docker |
|---|---|
| `WEB_PORT` | Cổng Public cho Nginx (Mặc định: `80`) |
| `VITE_API_URL` | Endpoint Backend kết nối từ Frontend (`/api/v1`) |
| `DATABASE_URL` | `postgresql://postgres:postgres123@postgres/rag_database` |
| `QDRANT_HOST` | `qdrant` |
| `MINIO_ENDPOINT` | `http://minio:9000` |
| `MINIO_ACCESS_KEY` | `admin` |
| `MINIO_SECRET_KEY` | `password123` |
| `REDIS_URL` | `redis://redis:6379/0` |
| `USE_CELERY` | `true` |

### Bước 3: Chạy hệ thống
Sử dụng lệnh sau để tải, build image và khởi chạy toàn bộ 7 container (Nginx, API, Worker, PostgreSQL, Qdrant, MinIO, Redis) trong chế độ background (`-d`):

```bash
docker compose up -d --build
```
> 💡 **Mẹo:** Kiểm tra trạng thái của các containers bằng lệnh `docker compose ps`. Nếu tất cả hiển thị `Up` (Xanh), hệ thống của bạn đã sẵn sàng!

- Giao diện người dùng: `http://localhost:80` (hoặc cổng `WEB_PORT` bạn cấu hình).
- MinIO Console: `http://localhost:9001` (Tài khoản mặc định: `admin`/`password123`).
- API Docs: `http://localhost:8000/docs`.

---

## 5. 📂 Cấu trúc thư mục cốt lõi (Core Structure)

Dự án được chia thành 2 phần chính: `frontend` và `backend`.

```text
WorkingOnTheWeekendLikeUsual/
├── docker-compose.yml       # Khởi tạo và liên kết các service container
├── frontend/                # React App (Vite + Tailwind + Zustand)
│   └── src/
│       └── features/        # Phân chia logic theo Domain Driven Design
│           ├── admin/       # Dashboard quản trị tài liệu, tiến trình Ingest
│           ├── auth/        # Xử lý xác thực người dùng
│           └── chat/        # Giao diện chat AI streaming với RAG
├── backend/                 # Python Backend
│   ├── app/                 # Chứa toàn bộ source code FastAPI
│   │   ├── api/             # Routes (Endpoints)
│   │   ├── core/            # Configs, Security, DB session
│   │   ├── services/        # Logic nghiệp vụ (RAG, Embedding, LLM)
│   │   └── worker.py        # Cấu hình Celery cho background tasks
│   ├── requirements.txt
│   └── Dockerfile
└── nginx/                   # Cấu hình Load Balancer / Proxy
```
