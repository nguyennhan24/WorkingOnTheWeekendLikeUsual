from langchain_community.document_loaders import PyMuPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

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

# TESTING
if __name__ == "__main__":
    # testing_minimal_document = process_pdf(r"core\parsers\minimal-document.pdf")
    testing_pdf_latex = process_pdf(r"core\parsers\pdflatex-4-pages.pdf")
    
    # In thử chunk đầu tiên ra xem
    # print(testing_minimal_document[0])

    # In thử tất cả chunk ra xem
    for i in range(0,  len(testing_pdf_latex)):
        print(f"Chunk {i+1}:")
        print(testing_pdf_latex[i])
        print("-" * 50  )
    
    pass
