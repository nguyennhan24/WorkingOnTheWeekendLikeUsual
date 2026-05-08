from core.storage.qdrant_client import QdrantManager

def main():
    print("--- KHỞI TẠO QDRANT (CHẠY TRÊN RAM) ---")
    db = QdrantManager(location=":memory:") 
    
    collection = "tai_chinh_test"
    
    # 1. Tạo fake news
    fake_chunks = [
        "Lợi nhuận ròng của Vinamilk trong quý 3 năm 2025 đạt mức cao kỷ lục.",
        "Ngân hàng trung ương quyết định tăng lãi suất.",
        "Công ty FPT dự kiến đầu tư 200 triệu USD vào AI tại Hà Nội."
    ]
    fake_metadata = [{"page": 10}, {"page": 15}, {"page": 22}]
    
    # 2. nhúng vector và lưu data
    print("\n--- LƯU DỮ LIỆU ---")
    db.embed_and_insert(collection, fake_chunks, fake_metadata)
    
    # 3. Fake user
    question = "FPT đổ bao nhiêu tiền vào AI?"
    print(f"\n--- TÌM KIẾM ---\nCâu hỏi: {question}")
    
    results = db.search(collection, question, top_k=2)
    for i, r in enumerate(results, 1):
        print(f"{i}. [Score: {r['score']:.4f}] - Trang {r['metadata'].get('page')}\n   {r['text']}")

if __name__ == "__main__":
    main()