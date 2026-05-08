import boto3
import asyncio
from botocore.exceptions import ClientError
from typing import BinaryIO

from .base import BaseStorage

class MinioStorage(BaseStorage):

    def __init__(self):
        self.bucket_name = 'rag-documents'
        self.s3_client = boto3.client(
            's3',
            endpoint_url = 'http://localhost:9000',
            aws_access_key_id = 'admin',
            aws_secret_access_key = 'password123'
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