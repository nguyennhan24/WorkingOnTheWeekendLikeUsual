import os
from collections.abc import Sequence

from langchain_classic.memory import ConversationBufferWindowMemory
from langchain_core.messages import BaseMessage
from langchain_community.chat_message_histories import SQLChatMessageHistory


BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STORAGE_DIR = os.path.join(BASE_DIR, "storage")
DB_PATH = f"sqlite:///{os.path.join(STORAGE_DIR, 'chat_history.db')}"

os.makedirs(STORAGE_DIR, exist_ok=True)


def get_session_memory(session_id: str, window_size: int = 5) -> ConversationBufferWindowMemory:
    chat_history = SQLChatMessageHistory(
        session_id=session_id,
        connection_string=DB_PATH,
    )
    return ConversationBufferWindowMemory(
        memory_key="chat_history",
        chat_memory=chat_history,
        k=window_size,
        return_messages=True,
    )


def get_chat_history(session_id: str, limit: int = 5) -> list[BaseMessage]:
    memory = get_session_memory(session_id)
    return memory.chat_memory.messages[-limit:]


def format_chat_history(messages: Sequence[BaseMessage]) -> str:
    formatted_messages: list[str] = []
    for message in messages:
        role = "User" if message.type == "human" else "Assistant"
        formatted_messages.append(f"{role}: {message.content}")
    return "\n".join(formatted_messages)


def save_chat_message(session_id: str, user_message: str, ai_message: str) -> None:
    memory = get_session_memory(session_id)
    memory.chat_memory.add_user_message(user_message)
    memory.chat_memory.add_ai_message(ai_message)
    print(f"[CHAT MEMORY] Saved chat history for session: {session_id}")


def clear_chat_history(session_id: str) -> None:
    memory = get_session_memory(session_id)
    memory.chat_memory.clear()
    print(f"[CHAT MEMORY] Cleared chat history for session: {session_id}")


if __name__ == "__main__":
    test_session = "ouch_team_test_01"

    save_chat_message(test_session, "RAG là gì vậy?", "RAG là Retrieval-Augmented Generation.")
    save_chat_message(test_session, "Nó có khó không?", "Cũng thử thách, nhưng team OUCH làm được!")

    for msg in get_chat_history(test_session):
        print(f"[{msg.type.upper()}]: {msg.content}")
