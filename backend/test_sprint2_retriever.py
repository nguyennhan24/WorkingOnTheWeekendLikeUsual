from core.storage.qdrant_client import QdrantManager
from core.retrievers.document_retriever import RetrieverPipeline

def main():
    # 1. Khởi tạo DB 
    db = QdrantManager(location=":memory:")
    collection = "tai_chinh_sprint2"
    
    # Giả lập dữ liệu đã Ingest
    fake_chunks = [
        "Doanh thu quý 1/2026 của công ty ABC đạt 1500 tỷ đồng, vượt mức kỳ vọng.",
        "Chi phí bán hàng tăng đột biến 30% do mở rộng hệ thống đại lý miền Nam.",
        "Công ty dự kiến chia cổ tức bằng tiền mặt tỷ lệ 15% vào tháng 8 tới.",
        "Ban lãnh đạo thông qua kế hoạch phát hành thêm 20 triệu cổ phiếu.",
        "Lợi nhuận sau thuế năm 2025 là 800 tỷ đồng.",
        "Công ty ABC đang đối mặt với rủi ro biến động tỷ giá do nhập khẩu nguyên liệu từ Mỹ."
    ]
    fake_metadata = [{"page": p} for p in range(1, 7)]
    
    print("Đang nạp dữ liệu mẫu vào Qdrant...")
    db.embed_and_insert(collection, fake_chunks, fake_metadata)

    # 2. Khởi tạo Retriever Pipeline
    retriever = RetrieverPipeline(qdrant_manager=db, collection_name=collection)
    
    # 3. Test câu hỏi
    question = "Tình hình lợi nhuận và doanh thu của công ty thế nào?"
    print(f"\n=== BẮT ĐẦU TEST RETRIEVER ===")
    
    # Lấy top 5 
    final_string_for_llm = retriever.get_context(query=question, top_k=5)
    
    print("=== CHUỖI STRING CUỐI CÙNG ĐỂ ĐƯA VÀO PROMPT ===")
    print(final_string_for_llm)

if __name__ == "__main__":
    main()