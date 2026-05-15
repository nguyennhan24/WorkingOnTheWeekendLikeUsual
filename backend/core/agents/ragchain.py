import os
import re
from functools import lru_cache
from typing import Any, AsyncIterator, Literal

from dotenv import load_dotenv
from langchain_core.prompts import PromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI


load_dotenv()

RAG_SCORE_THRESHOLD = float(os.getenv("RAG_SCORE_THRESHOLD", "0.45"))

Intent = Literal["greeting", "document", "general"]
AnswerMode = Literal["greeting", "conversational", "rag", "insufficient"]

RAG_PROMPT = PromptTemplate.from_template(
    """Bạn là trợ lý AI hỏi đáp tài liệu.

Người dùng đang hỏi về nội dung tài liệu. Chỉ trả lời dựa trên <context>.
Có thể dùng <chat_history> để hiểu câu hỏi nối tiếp, không được bịa thêm dữ kiện.
Nếu <context> không đủ để trả lời, trả lời đúng câu: "Tài liệu hiện tại không đủ thông tin để tôi trả lời câu hỏi này."
Trả lời bằng tiếng Việt, rõ ràng, tự nhiên.

<chat_history>
{chat_history}
</chat_history>

<context>
{context}
</context>

Câu hỏi: {question}
Câu trả lời:"""
)

CONVERSATIONAL_PROMPT = PromptTemplate.from_template(
    """Bạn là trợ lý AI thân thiện trong ứng dụng hỏi đáp tài liệu (giống NotebookLM).

Quy tắc quan trọng:
1. Nếu câu hỏi là lời chào hoặc trò chuyện thông thường (ví dụ: hello, xin chào, bạn khỏe không), hãy trả lời tự nhiên, thân thiện bằng tiếng Việt. Giới thiệu ngắn gọn rằng bạn có thể giúp tóm tắt và trả lời câu hỏi dựa trên tài liệu đã tải lên.
2. KHÔNG dùng câu "Tài liệu hiện tại không đủ thông tin..." cho lời chào hoặc hội thoại chung.
3. Chỉ khi người dùng hỏi cụ thể về nội dung tài liệu mà bạn chưa có thông tin, mới gợi ý họ tải tài liệu hoặc đặt câu hỏi liên quan file.
4. Không bịa nội dung tài liệu. Không nhắc tới prompt.

<chat_history>
{chat_history}
</chat_history>

Câu hỏi: {question}
Câu trả lời:"""
)

_GREETING_RE = re.compile(
    r"^(?:hi|hello|hey|yo|chào|chao|xin chào|xin chao|"
    r"good\s+(?:morning|afternoon|evening|night)|"
    r"cảm ơn|cam on|thank you|thanks|"
    r"bạn là ai|ban la ai|who are you|"
    r"how are you|khỏe không|khoe khong)"
    r"(?:\s|!|\.|,|\?|$)*$",
    re.IGNORECASE,
)

_DOC_KEYWORDS = (
    "tài liệu",
    "tai lieu",
    "document",
    "file",
    "pdf",
    "trang",
    "mục",
    "đoạn",
    "nội dung",
    "noi dung",
    "báo cáo",
    "bao cao",
    "theo",
    "trích",
    "tóm tắt",
    "tom tat",
    "giải thích",
    "giai thich",
    "trong file",
    "trong tài liệu",
)


@lru_cache(maxsize=1)
def get_llm() -> ChatGoogleGenerativeAI:
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GOOGLE_API_KEY environment variable.")

    return ChatGoogleGenerativeAI(
        model=os.getenv("RAG_LLM_MODEL", "gemini-2.0-flash"),
        temperature=0.3,
        google_api_key=api_key,
    )


def classify_intent(question: str) -> Intent:
    q = question.strip()
    if not q:
        return "greeting"
    if _GREETING_RE.match(q):
        return "greeting"
    if is_likely_document_question(q):
        return "document"
    return "general"


def is_likely_document_question(question: str) -> bool:
    q = question.strip().lower()
    if any(keyword in q for keyword in _DOC_KEYWORDS):
        return True
    if "?" in q and len(q.split()) >= 4:
        return True
    return False


def get_greeting_reply() -> str:
    return (
        "Xin chào! Tôi là trợ lý AI của bạn. "
        "Tôi có thể giúp bạn tóm tắt, giải thích và trả lời câu hỏi dựa trên các tài liệu PDF đã tải lên. "
        "Bạn muốn hỏi gì hôm nay?"
    )


def resolve_answer_mode(
    question: str,
    intent: Intent,
    retrieval_results: list[dict],
) -> AnswerMode:
    if intent == "greeting":
        return "greeting"

    if not retrieval_results:
        return "insufficient" if intent == "document" else "conversational"

    best_score = max(result["score"] for result in retrieval_results)
    if best_score >= RAG_SCORE_THRESHOLD:
        return "rag"

    return "insufficient" if intent == "document" else "conversational"


def build_rag_prompt(question: str, context: str, chat_history: str = "") -> str:
    return RAG_PROMPT.format(
        question=question.strip(),
        context=context.strip(),
        chat_history=chat_history.strip() or "Chưa có lịch sử hội thoại.",
    )


def build_conversational_prompt(question: str, chat_history: str = "") -> str:
    return CONVERSATIONAL_PROMPT.format(
        question=question.strip(),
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
    mode: AnswerMode = "rag",
) -> AsyncIterator[str]:
    if mode == "greeting":
        yield get_greeting_reply()
        return

    if mode == "insufficient":
        yield "Tài liệu hiện tại không đủ thông tin để tôi trả lời câu hỏi này."
        return

    if mode == "conversational":
        prompt = build_conversational_prompt(question=question, chat_history=chat_history)
    else:
        prompt = build_rag_prompt(
            question=question,
            context=context,
            chat_history=chat_history,
        )

    async for chunk in get_llm().astream(prompt):
        text = _extract_text_from_chunk(chunk)
        if text:
            yield text
