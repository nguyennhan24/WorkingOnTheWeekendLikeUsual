# 1. Mua xe tải nền Linux đã cài sẵn Python 3.13.9 (bản slim siêu nhẹ)
FROM python:3.13.9-slim

# 2. Quy định phòng bếp làm việc ở bên trong xe là thư mục /app
WORKDIR /app

# 3. Dán danh sách đi chợ lên tường phòng bếp
COPY requirements.txt .

# 4. Sai nhân viên đi mua đồ theo danh sách (không giữ lại rác nilon để xe nhẹ hơn)
RUN pip install --no-cache-dir -r requirements.txt

# 5. Bê toàn bộ nồi niêu xoong chảo (code của bạn) vào trong bếp
COPY . .

RUN mkdir -p /app/temp_uploads

# 6. Mệnh lệnh cuối cùng khi xe tải lăn bánh: Bật bếp (chạy API)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]