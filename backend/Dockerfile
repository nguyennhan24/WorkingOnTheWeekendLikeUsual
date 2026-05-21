# ============================================
# Stage 1: Cài dependencies (cache layer nặng)
# ============================================
FROM python:3.13.9-slim AS deps

WORKDIR /app

# Cài system dependencies cần cho psycopg2-binary, PyMuPDF
RUN apt-get update && \
    apt-get install -y --no-install-recommends gcc libpq-dev && \
    rm -rf /var/lib/apt/lists/*

# Copy requirements trước — layer này chỉ rebuild khi requirements.txt thay đổi
COPY requirements.txt .

# Ép cài PyTorch bản CPU (nhẹ hơn bản CUDA ~2GB)
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu

# ============================================
# Stage 2: Image chạy thực tế (nhẹ hơn)
# ============================================
FROM python:3.13.9-slim AS runtime

WORKDIR /app

# Cài runtime libs (không cần gcc nữa)
RUN apt-get update && \
    apt-get install -y --no-install-recommends libpq5 && \
    rm -rf /var/lib/apt/lists/*

# Copy dependencies đã cài từ stage 1
COPY --from=deps /install /usr/local

# Copy source code
COPY . .

RUN mkdir -p /app/temp_uploads

# Mặc định chạy API server
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]