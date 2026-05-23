import os
from qdrant_client import QdrantClient
from qdrant_client.http.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue, FilterSelector
from sentence_transformers import SentenceTransformer
from qdrant_client.http import models
import uuid

from functools import lru_cache

@lru_cache(maxsize=1)
def get_embedding_model():
    print("Đang tải mô hình Embedding...")
    return SentenceTransformer('keepitreal/vietnamese-sbert')

class QdrantManager:
    def __init__(self, host=None, port=None, location=None):
        host = host or os.getenv("QDRANT_HOST", "localhost")
        port = port or int(os.getenv("QDRANT_PORT", "6333"))
        if location:
            self.client = QdrantClient(location=location)
        else:
            self.client = QdrantClient(host=host, port=port)
        
        # Lazy init — model chỉ load khi thực sự cần, không load khi khởi động container
        self._vector_size = None

    @property
    def vector_size(self):
        if self._vector_size is None:
            self._vector_size = get_embedding_model().get_embedding_dimension()
        return self._vector_size

    # Tạo không gian để lưu trữ
    def create_collection(self, collection_name: str):
        collections = self.client.get_collections().collections
        if not any(col.name == collection_name for col in collections):
            self.client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(size=self.vector_size, distance=Distance.COSINE),
            )
            print(f"[+] Đã tạo mới collection: {collection_name}")


    def embed_and_insert(self, collection_name: str, chunks: list[str], metadata: list[dict]):
        self.create_collection(collection_name)
        # Chuyển danh sách văn bản thành ma trận vector
        embeddings = get_embedding_model().encode(chunks).tolist()
        
        points = []
        #Theo gemini thì là gói từng thông tin của văn bản kèm vector thành 1 cấu trúc
        for chunk, vector, meta in zip(chunks, embeddings, metadata):
            point_id = str(uuid.uuid4())
            payload = {"text": chunk, **meta}
            points.append(PointStruct(id=point_id, vector=vector, payload=payload))
            
        self.client.upsert(collection_name=collection_name, points=points)
        print(f"[+] Đã lưu {len(points)} vectors vào Qdrant!")

    #Tìm kiếm theo ngữ nghĩa
    def search(self, collection_name: str, query: str, top_k: int = 5, filter_doc_ids: list[str] = None):
        collections = self.client.get_collections().collections
        if not any(col.name == collection_name for col in collections):
            return []

        query_vector = get_embedding_model().encode(query).tolist()
        
        query_filter = None
        if filter_doc_ids:
            query_filter = models.Filter(
                must=[
                    models.FieldCondition(
                        key="doc_id",
                        match=models.MatchAny(any=filter_doc_ids)
                    )
                ]
            )

        search_result = self.client.query_points(
            collection_name=collection_name,
            query=query_vector,
            query_filter=query_filter,
            limit=top_k
        ).points
        
        results = []
        for hit in search_result:
            results.append({
                "score": hit.score,
                "text": hit.payload.get("text", ""),
                "metadata": {k: v for k, v in hit.payload.items() if k != "text"}
            })
        return results
    
    def delete_by_doc_id(self, collection_name: str, doc_id: str) :

        try:
            #Tạo selector dựa trên doc_id
            query_filter = models.Filter(
                must=[
                    models.FieldCondition(
                        key="doc_id",
                        match=models.MatchValue(value=doc_id)
                    )
                ]
            )

            selector = models.FilterSelector(filter=query_filter)
            result = self.client.delete(
                collection_name=collection_name,
                points_selector=selector
            )
            print(f"Deleted vector of: {doc_id}")
            return result
        
        except Exception as e:
            print(f"Error in deleting: {e}")

    def get_stats(self):
        try:
            collections = self.client.get_collections().collections
            total_collections = len(collections)
            total_vectors = 0
            for col in collections:
                info = self.client.get_collection(col.name)
                total_vectors += info.points_count
            return {
                "total_vectors": total_vectors,
                "total_collections": total_collections,
                "status": "Online"
            }
        except Exception:
            return {
                "total_vectors": 0,
                "total_collections": 0,
                "status": "Offline"
            }

# Lazy singleton — chỉ tạo instance khi gọi get_qdrant(), không tạo khi import module
_qdrant_db = None

def get_qdrant():
    global _qdrant_db
    if _qdrant_db is None:
        _qdrant_db = QdrantManager()
    return _qdrant_db