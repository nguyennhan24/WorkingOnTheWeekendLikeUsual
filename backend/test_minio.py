import io
from core.storage.minio_client import MinioStorage

def test_upload():
    # 1. Khởi tạo kho lưu trữ
    storage = MinioStorage()
    print("Khởi tạo kết nối MinIO thành công!")
    
    # 2. Tạo một file PDF giả để test
    file_name = "test_tai_lieu.pdf"
    file_stream = io.BytesIO(b"%PDF-1.4\n%File PDF gia lap de test MinIO.")
    
    # 3. Chạy thử hàm upload
    success = storage.upload_file(file_stream, file_name)
    if success:
        print("✅ Upload thành công!")
        print("🔗 Link tải:", storage.get_file_url(file_name))
    else:
        print("❌ Upload thất bại.")

if __name__ == "__main__":
    test_upload()