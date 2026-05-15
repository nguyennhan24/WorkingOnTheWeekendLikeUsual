import asyncio
import os

import boto3
from botocore.exceptions import ClientError
from typing import BinaryIO

from .base import BaseStorage

class MinioStorage(BaseStorage):

    def __init__(self):
        self.bucket_name = os.getenv('MINIO_BUCKET', 'rag-documents')
        endpoint_url = os.getenv('MINIO_ENDPOINT', 'http://localhost:9000')
        self.s3_client = boto3.client(
            's3',
            endpoint_url=endpoint_url,
            aws_access_key_id=os.getenv('MINIO_ACCESS_KEY', 'admin'),
            aws_secret_access_key=os.getenv('MINIO_SECRET_KEY', 'password123'),
        )
        self._ensure_bucket_exists()

    def _ensure_bucket_exists(self):
        try:
            self.s3_client.head_bucket(Bucket=self.bucket_name)
            return True
        except ClientError:
            self.s3_client.create_bucket(Bucket=self.bucket_name)
            print(f"Đã tự động tạo bucket: {self.bucket_name}")       

    # Sử dụng async và await để tránh hệ thống bị đóng băng khi xử lý các tác vụ tốn thời gian(VD: Tải 1 file quá lớn)
    async def upload_file(self, file_stream: BinaryIO, file_name: str) -> bool:
        try:
            await asyncio.to_thread(
                self.s3_client.upload_fileobj,
                file_stream, 
                self.bucket_name, 
                file_name
            )
            return True
        except ClientError as e:
            print("Lỗi upload file: {e}")
            return False
        
    def download_to_path(self, file_name: str, dest_path: str) -> bool:
        """Download object from MinIO to a local path (sync — for Celery worker)."""
        try:
            os.makedirs(os.path.dirname(dest_path) or ".", exist_ok=True)
            self.s3_client.download_file(self.bucket_name, file_name, dest_path)
            return True
        except ClientError as exc:
            print(f"Lỗi download file {file_name}: {exc}")
            return False

    async def remove_file(self, file_name: str) -> bool:
        try:
            await asyncio.to_thread(
                self.s3_client.delete_object,
                Bucket=self.bucket_name,
                Key=file_name
            )
            return True
        except ClientError:
            return False

    async def get_file_url(self, file_name: str) -> bool:
        try:
            url = await asyncio.to_thread(
                self.s3_client.generate_presigned_url,
                "get_object",
                Params={'Bucket': self.bucket_name, 'Key': file_name},
                ExpiresIn=3600
            )
            return url
        
        except ClientError:
            print("Chưa lấy được URL của file")
            return " "
        
_storage_instance = MinioStorage()

# Sử dụng hàm này để nhúng API
def get_storage() -> BaseStorage:
    return _storage_instance 