from langchain_core.prompts import PromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from dotenv import load_dotenv
from langchain_core.runnables import RunnablePassthrough
from langchain_core.output_parsers import StrOutputParser
from langchain_huggingface import HuggingFaceEmbeddings
from qdrant_client import QdrantClient
from langchain_qdrant import QdrantVectorStore
import os

sys_template = PromptTemplate.from_template(
 """Bạn là một trợ lý AI đáng tin cậy. Nhiệm vụ của bạn là trả lời câu hỏi dựa trên tài liệu được cung cấp.
Tuyệt đối tuân thủ các quy tắc sau:
1. Chỉ sử dụng thông tin trong thẻ <context> để trả lời.
2. Nếu thông tin không có trong <context>, hãy trả lời: \"Tài liệu hiện tại không đủ thông tin để tôi trả lời câu hỏi này.\"
3. Không tự bịa đặt, không thêm thắt kiến thức cá nhân vào câu trả lời.

<context>
{context}
</context>

Câu hỏi: {question}
Câu trả lời:"""   
)

load_dotenv()

embeddings = HuggingFaceEmbeddings(
    model_name="keepitreal/vietnamese-sbert"
)

client = QdrantClient(host="localhost", port=6333)

collection_name = "rag_documents"

qdrant_store = QdrantVectorStore(
    client=client,
    collection_name=collection_name,
    embedding=embeddings
)

retriever = qdrant_store.as_retriever(search_kwargs={"k":5})

llm = ChatGoogleGenerativeAI(
    model="gemini-3-flash-preview",
    temperature=0,
    google_api_key=os.getenv("GOOGLE_API_KEY")
)

chain = (
    {"context": retriever, "question": RunnablePassthrough()} 
    | sys_template 
    | llm 
    | StrOutputParser()
)