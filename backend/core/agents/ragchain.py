import os
from typing import AsyncIterator, Callable, List

from dotenv import load_dotenv
from langchain_core.messages import BaseMessage, HumanMessage
from langchain_core.tools import StructuredTool
from langchain_core.language_models import BaseChatModel
from langchain.agents import create_agent
from core.llm.factory import create_llm

load_dotenv()


def get_llm(provider: str = None, model: str = None) -> BaseChatModel:
    """Get LLM instance from factory.

    Args:
        provider: LLM provider name (default: from env DEFAULT_LLM_PROVIDER)
        model: Model name (default: from env DEFAULT_LLM_MODEL)
    """
    provider = provider or os.getenv("DEFAULT_LLM_PROVIDER", "gemini")
    model = model or os.getenv("DEFAULT_LLM_MODEL", "gemini-2.5-flash-lite")
    return create_llm(provider, model)


SYSTEM_PROMPT = """Bạn là trợ lý AI thông minh trong ứng dụng hỏi đáp tài liệu.

Quy tắc quan trọng:
1. Bạn có công cụ `search_documents` để tìm kiếm nội dung từ tài liệu PDF của người dùng.
2. Nếu câu hỏi yêu cầu thông tin cụ thể (ví dụ: giải thích, tóm tắt, tìm số liệu, "theo tài liệu"), hãy LUÔN gọi công cụ `search_documents` trước khi trả lời.
3. Nếu người dùng chỉ chào hỏi bình thường (hi, hello, khỏe không), hãy trả lời thân thiện, giới thiệu bạn có thể giúp hỏi đáp tài liệu và KHÔNG gọi công cụ tìm kiếm.
4. Trả lời bằng tiếng Việt, rõ ràng, tự nhiên.
5. Nếu công cụ tìm kiếm không trả về thông tin phù hợp, hãy thông báo rõ ràng là "Tài liệu hiện tại không đủ thông tin để trả lời câu hỏi này."
6. KHÔNG bịa thêm dữ kiện ngoài tài liệu tìm được.

Định dạng trả lời (sử dụng Markdown):
- Dùng **text** cho in đậm, *text* cho in nghiêng
- Dùng # Heading, ## Subheading cho tiêu đề
- Dùng - hoặc * cho danh sách không thứ tự; 1. 2. 3. cho danh sách có thứ tự
- Dùng `code` cho mã inline, ``` cho code block
- Dùng > cho trích dẫn từ tài liệu
- Dùng | | cho bảng khi cần so sánh thông tin
"""


def create_rag_agent(search_func: Callable[[str], str], provider: str = "gemini", model: str = "gemini-2.5-flash-lite"):
    """Create RAG agent with specified LLM provider and model.

    Args:
        search_func: Function to search documents
        provider: LLM provider name
        model: Model name for the provider
    """
    search_documents = StructuredTool.from_function(
        func=search_func,
        name="search_documents",
        description="Tìm kiếm thông tin từ các tài liệu PDF của người dùng để lấy ngữ cảnh trả lời."
    )

    llm = get_llm(provider, model)
    return create_agent(
        llm,
        tools=[search_documents],
        system_prompt=SYSTEM_PROMPT
    )


async def stream_agent_answer(
    agent,
    question: str,
    chat_history: List[BaseMessage],
) -> AsyncIterator[str]:

    messages = list(chat_history) + [HumanMessage(content=question)]

    # astream_events allows us to stream token by token even from inside a tool-calling agent
    async for event in agent.astream_events({"messages": messages}, version="v2"):
        kind = event["event"]
        if kind == "on_chat_model_stream":
            content = event["data"]["chunk"].content
            if content and isinstance(content, str):
                yield content
