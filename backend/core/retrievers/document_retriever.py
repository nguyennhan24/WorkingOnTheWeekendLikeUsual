from core.storage.qdrant_client import QdrantManager

class RetrieverPipeline:
    def __init__(self, qdrant_manager: QdrantManager, collection_name: str):
        self.db = qdrant_manager
        self.collection_name = collection_name

    def get_context(self, query: str, top_k: int = 5) -> str:
        """
        Nhận câu hỏi, tìm kiếm trong VectorDB, in ra terminal 
        và gộp thành 1 string duy nhất cho LLM.
        """
        raw_results = self.db.search(
            collection_name=self.collection_name, 
            query=query, 
            top_k=top_k
        )

        # 1. Khởi tạo chuỗi rỗng để gom dữ liệu
        formatted_context = ""
        
        print(f"\n[RETRIEVER LOG] Tìm thấy {len(raw_results)} đoạn văn liên quan cho câu hỏi: '{query}'")
        
        # 2. Duyệt qua từng kết quả, format và in ra terminal 
        for i, result in enumerate(raw_results, 1):
            text = result['text']
            score = result['score']
            page = result['metadata'].get('page', 'N/A')
            
            # --- YÊU CẦU: In ra terminal ---
            print(f"  [{i}] Độ khớp: {score:.4f} | Nguồn: Trang {page}")
            print(f"  Nội dung: {text[:100]}... (đã rút gọn hiển thị)\n")
            
            # --- YÊU CẦU: Format thành 1 chuỗi ---
            # Gắn thêm nhãn để AI (phần của Nhân) phân biệt được các đoạn tài liệu khác nhau
            formatted_context += f"--- Nguồn tài liệu {i} (Trang {page}) ---\n{text}\n\n"

        return formatted_context.strip()