from langchain_community.document_loaders import PyMuPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pathlib import Path
from unstructured_client import UnstructuredClient
from unstructured_client.models import shared, operations
from unstructured_client.models.errors import SDKError

import os
import json # Thêm thư viện này ở đầu file để in dictionary đẹp hơn

def process_pdf(file_path: str):
    print(f"Reading file: {file_path}...")
    
    # Step 1: PARSER (extract Text + Metadata)
    loader = PyMuPDFLoader(file_path)
    # load() function will automatically extract text and store page number in metadata
    pages = loader.load() 
    print(f"Found {len(pages)} pages.")


    # Step 2: CHUNKER (chunk text)
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,       # each chunk contains maximum 1000 char
        chunk_overlap=200,     # keep 200 characters of overlap between chunks to maintain context
        separators=["\n\n", "\n", ".", " ", ""] # prioritize splitting at paragraph breaks -> sentence breaks -> space
    )
    # Put pages into the text splitter, it will return a list of chunks with metadata (including page number)
    chunks = text_splitter.split_documents(pages)
    
    # Step 3: format output
    final_output = []
    for i, chunk in enumerate(chunks):
        final_output.append({
            "chunk_id": i + 1,
            "text": chunk.page_content,
            "metadata": {
                "source_file": file_path,
                "page_number": chunk.metadata.get("page", 0) + 1 # PyMuPDF counts from 0
            }
        })
        
    print(f"Chunk into {len(final_output)} chunks.")
    return final_output

def process_advance(file_path: str):
    print(f"Reading file with Unstructured API (Advanced Mode): {file_path}...")
    
    # 1. Khai báo thông tin API (Thay bằng Key và URL của bro)
    client = UnstructuredClient(
        # ĐIỀN API KEY VÀ URL VÀO ĐÂY, HOẶC SỬ DỤNG BIẾN MÔI TRƯỜNG ĐỂ BẢO MẬT
        api_key_auth="DHJaFUFOan0XvOyU9YGlQJSN0gyVhD",
        server_url="https://api.unstructuredapp.io/general/v0/general",
    )
    
    final_output = []
    
    # 2. Gọi API Bóc tách và Chunking tự động trên server
    with open(file_path, "rb") as f:
        # TẠO THAM SỐ (Đổi tên thành params)
        params = shared.PartitionParameters(
            files=shared.Files(
                content=f.read(),
                file_name=file_path,
            ),
            strategy=shared.Strategy.HI_RES, 
            chunking_strategy="by_title",    
            max_characters=1000,             
        )
        
        # CÁI HỘP ĐÓNG GÓI CHỮA LỖI Ở ĐÂY:
        req = operations.PartitionRequest(
            partition_parameters=params
        )

        try:
            # Gọi API y như cũ
            res = client.general.partition(request=req)
            elements = res.elements
        except SDKError as e:
            print(f"API error: {e}")
            return []

    # 3. Format lại Output Y HỆT HÀM CŨ để hệ thống không bị gãy
    for i, el in enumerate(elements):
        # Mặc định lấy text thường
        content = el.get("text", "")
        
        # Nếu phần tử này là Bảng (Table), ưu tiên lấy mã HTML để LLM dóng cột/hàng cho chuẩn
        if el.get("type") == "Table":
            html_content = el.get("metadata", {}).get("text_as_html")
            if html_content:
                content = html_content 

        # Đóng gói y hệt cấu trúc cũ
        final_output.append({
            "chunk_id": i + 1,
            "text": content,
            "metadata": {
                "source_file": file_path,
                # Lấy số trang từ metadata của API, nếu không có thì để mặc định 1
                "page_number": el.get("metadata", {}).get("page_number", 1) 
            }
        })
        
    print(f"Advanced Chunking into {len(final_output)} chunks.")
    return final_output

# TESTING
if __name__ == "__main__":

    current_dir = Path(__file__).parent

    pdf_path = current_dir / "pdflatex-4-pages.pdf"
    table_path = current_dir / "sample-tables.pdf"

    # testing_minimal_document = process_pdf(r"core\parsers\minimal-document.pdf")
    testing_pdf_latex = process_pdf(str(table_path))
    testing_pdf_latex_advance = process_advance(str(table_path))
    
    # In thử chunk đầu tiên ra xem
    # print(testing_minimal_document[0])

    # In thử tất cả chunk ra xem
    for i in range(0,  len(testing_pdf_latex)):
        print(f"Chunk {i+1}:")
        print(testing_pdf_latex[i])
        print("-" * 50  )
    
    for i in range(0, min(4, len(testing_pdf_latex_advance))):
        print(f"Advanced Chunk {i+1}:")
        print(testing_pdf_latex_advance[i])
        print("-" * 50  )
    pass
