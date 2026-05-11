import os
from langchain_classic.memory import ConversationBufferWindowMemory
from langchain_community.chat_message_histories import SQLChatMessageHistory

# Đảm bảo đường dẫn lưu DB luôn chuẩn xác dù chạy từ đâu
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = f"sqlite:///{os.path.join(BASE_DIR, 'storage', 'chat_history.db')}"

def get_session_memory(session_id: str, window_size: int = 5) -> ConversationBufferWindowMemory:
    """
    Hàm lõi: Khởi tạo kết nối với DB và cài đặt giới hạn 5 tin nhắn.
    """
    chat_history = SQLChatMessageHistory(
        session_id=session_id,
        connection_string=DB_PATH
    )
    return ConversationBufferWindowMemory(
        memory_key="chat_history", # Tên biến này rất quan trọng để LLM nhận diện
        chat_memory=chat_history,
        k=window_size,
        return_messages=True
    )

def get_chat_history(session_id: str):
    """
    Hàm Read (Cho Nhân): Lấy 5 tin nhắn gần nhất để làm Context cho LLM.
    """
    memory = get_session_memory(session_id)
    # Lấy danh sách tin nhắn từ bộ nhớ
    messages = memory.chat_memory.messages
    return messages

def save_chat_message(session_id: str, user_message: str, ai_message: str):
    """
    Hàm Create/Update (Cho Dũng): Lưu cả câu hỏi của User và câu trả lời của AI vào DB.
    """
    memory = get_session_memory(session_id)
    memory.chat_memory.add_user_message(user_message)
    memory.chat_memory.add_ai_message(ai_message)
    print(f"✅ Đã lưu lịch sử chat cho session: {session_id}")

# ==== KHU VỰC TEST CHO ANH EM TRONG TEAM ====
if __name__ == "__main__":
    test_session = "ouch_team_test_01"
    
    print("--- 1. Test lưu tin nhắn ---")
    save_chat_message(test_session, "RAG là gì vậy?", "RAG là Retrieval-Augmented Generation.")
    save_chat_message(test_session, "Nó có khó không?", "Cũng thử thách, nhưng team OUCH làm được!")
    
    print("\n--- 2. Test lấy lịch sử ---")
    history = get_chat_history(test_session)
    for msg in history:
        # msg.type sẽ in ra 'human' hoặc 'ai'
        print(f"[{msg.type.upper()}]: {msg.content}")