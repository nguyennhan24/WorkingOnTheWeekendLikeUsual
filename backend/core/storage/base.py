from abc import ABC, abstractmethod
from typing import BinaryIO

class BaseStorage(ABC):
    "Tất cả các loại lưu trữ sau đều phải tuân theo các hàm này(MinIO, S3, Local)"

    @abstractmethod
    def upload_file(self, file_stream: BinaryIO, file_name: str) -> bool:

        raise("Dont have upload_file_method")
    
    @abstractmethod
    def remove_file(self, file_name: str) -> bool:

        raise("Dont have remove_file_method")
    
    @abstractmethod
    def get_file_url(self, file_name: str) -> bool:

        raise("Dont have get_file_url_method")
    

