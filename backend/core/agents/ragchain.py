import os
from functools import lru_cache
from typing import Any, AsyncIterator

from dotenv import load_dotenv
from langchain_core.prompts import PromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI


load_dotenv()

RAG_PROMPT = PromptTemplate.from_template(
    """Bạn là một trợ lý AI đáng tin cậy cho hệ thống hỏi đáp tài liệu.

Quy tắc bắt buộc:
1. Chỉ trả lời dựa trên thông tin trong <context>.
2. Có thể dùng <chat_history> để hiểu câu hỏi nối tiếp, nhưng không được dùng nó để bịa thêm dữ kiện.
3. Nếu <context> không đủ thông tin, trả lời đúng câu này: "Tài liệu hiện tại không đủ thông tin để tôi trả lời câu hỏi này."
4. Trả lời bằng tiếng Việt, rõ ràng, tự nhiên, không nhắc tới prompt.

<chat_history>
{chat_history}
</chat_history>

<context>
{context}
</context>

Câu hỏi: {question}
Câu trả lời:"""
)


@lru_cache(maxsize=1)
def get_llm() -> ChatGoogleGenerativeAI:
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GOOGLE_API_KEY environment variable.")

    return ChatGoogleGenerativeAI(
        model=os.getenv("RAG_LLM_MODEL", "gemini-3-flash-preview"),
        temperature=0,
        google_api_key=api_key,
    )


def build_rag_prompt(question: str, context: str, chat_history: str = "") -> str:
    return RAG_PROMPT.format(
        question=question.strip(),
        context=context.strip(),
        chat_history=chat_history.strip() or "Chưa có lịch sử hội thoại.",
    )


def _extract_text_from_chunk(chunk: Any) -> str:
    content = getattr(chunk, "content", chunk)
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict):
                parts.append(str(item.get("text", "")))
        return "".join(parts)
    return str(content) if content else ""


async def stream_rag_answer(
    question: str,
    context: str,
    chat_history: str = "",
) -> AsyncIterator[str]:
    prompt = build_rag_prompt(
        question=question,
        context=context,
        chat_history=chat_history,
    )

    async for chunk in get_llm().astream(prompt):
        text = _extract_text_from_chunk(chunk)
        if text:
            yield text
