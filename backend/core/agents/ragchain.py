import os
from typing import AsyncIterator, Callable, List

from dotenv import load_dotenv
from langchain_core.messages import BaseMessage, HumanMessage
from langchain_core.tools import StructuredTool
from langchain_core.language_models import BaseChatModel
from langgraph.prebuilt import create_react_agent
from core.llm.factory import create_llm
import os
from dotenv import load_dotenv

load_dotenv()

def get_llm(provider: str = None, model: str = None) -> BaseChatModel:
    """Get LLM instance from factory.

    Args:
        provider: LLM provider name (default: from env DEFAULT_LLM_PROVIDER)
        model: Model name (default: from env DEFAULT_LLM_MODEL)
    """
    provider = provider or os.getenv("DEFAULT_LLM_PROVIDER", "gemini")
    model = model or os.getenv("DEFAULT_LLM_MODEL", "gemini-2.5-flash")
    return create_llm(provider, model)

SYSTEM_PROMPT = """Bạn là trợ lý AI thông minh trong ứng dụng hỏi đáp tài liệu.

Quy tắc quan trọng:
1. Bạn có công cụ `search_documents` để tìm kiếm nội dung từ tài liệu PDF của người dùng.
2. Nếu câu hỏi yêu cầu thông tin cụ thể (ví dụ: giải thích, tóm tắt, tìm số liệu, "theo tài liệu"), hãy LUÔN gọi công cụ `search_documents` trước khi trả lời.
3. Nếu người dùng chỉ chào hỏi bình thường (hi, hello, khỏe không), hãy trả lời thân thiện, giới thiệu bạn có thể giúp hỏi đáp tài liệu và KHÔNG gọi công cụ tìm kiếm.
4. Trả lời bằng tiếng Việt, rõ ràng, tự nhiên.
5. Nếu công cụ tìm kiếm trả về thông tin không khớp hoàn toàn với câu hỏi (ví dụ hỏi "phần 1" nhưng kết quả là đoạn khác), ĐỪNG từ chối trả lời. Hãy nói "Tôi không tìm thấy thông tin chính xác về [câu hỏi], nhưng tài liệu có đề cập đến..." và tóm tắt nội dung bạn tìm được.
6. KHÔNG bịa thêm dữ kiện ngoài tài liệu tìm được.
7. LUÔN LUÔN liệt kê danh sách các tài liệu tham khảo ở CÚI CÙNG của câu trả lời dưới dạng:
   ### Nguồn tham khảo:
   - [Tên tài liệu] (Trang X)

Định dạng trả lời (sử dụng Markdown):
- Dùng **text** cho in đậm, *text* cho in nghiêng
- Dùng # Heading, ## Subheading cho tiêu đề
- Dùng - hoặc * cho danh sách không thứ tự; 1. 2. 3. cho danh sách có thứ tự
- Dùng `code` cho mã inline, ``` cho code block
- Dùng > cho trích dẫn từ tài liệu
- Dùng | | cho bảng khi cần so sánh thông tin
"""

def create_rag_agent(search_func: Callable[[str], str], provider: str = "gemini", model: str = "gemini-2.5-flash"):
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
    return create_react_agent(
        llm,
        tools=[search_documents],
        prompt=SYSTEM_PROMPT
    )


async def stream_agent_answer(
    agent,
    question: str,
    chat_history: List[BaseMessage],
) -> AsyncIterator[str]:

    messages = list(chat_history) + [HumanMessage(content=question)]

    # Using standard LangGraph streaming
    async for event in agent.astream_events({"messages": messages}, version="v2"):
        kind = event["event"]
        if kind == "on_chat_model_stream":
            content = event["data"]["chunk"].content
            if content:
                if isinstance(content, str):
                    yield content
                elif isinstance(content, list):
                    for item in content:
                        if isinstance(item, dict) and "text" in item:
                            yield item["text"]
                        elif isinstance(item, str):
                            yield item
        elif kind == "on_chat_model_end":
            output = event["data"]["output"]
            if hasattr(output, "usage_metadata") and output.usage_metadata:
                yield {"__token_usage": output.usage_metadata}
