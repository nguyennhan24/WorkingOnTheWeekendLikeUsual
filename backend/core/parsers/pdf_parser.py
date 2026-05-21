from langchain_community.document_loaders import PyMuPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pathlib import Path
from unstructured_client import UnstructuredClient
from unstructured_client.models import shared, operations
from unstructured_client.models.errors import SDKError
import re
import os
import json

def process_pdf(file_path: str):
    print(f"Reading file: {file_path}...")
    
    # Step 1: PARSER (extract Text + Metadata)
    loader = PyMuPDFLoader(file_path)
    pages = loader.load() 
    print(f"Found {len(pages)} pages.")

    # Step 2: Preserve structure by normalizing whitespace
    for page in pages:
        # Preserve paragraph breaks but normalize multiple spaces
        text = page.page_content
        # Replace multiple newlines with double newline (preserve paragraphs)
        text = re.sub(r'\n{3,}', '\n\n', text)
        # Replace tabs with spaces
        text = text.replace('\t', '  ')
        # Preserve bullet points and numbered lists
        text = re.sub(r'(\n\s*[-•*])', '\n-', text)
        text = re.sub(r'(\n\s*\d+\.)', '\n1.', text)
        page.page_content = text

    # Step 3: CHUNKER (chunk text with structure preservation)
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        # Prioritize splitting at structural boundaries
        separators=[
            "\n\n",      # Paragraph breaks (highest priority)
            "\n",        # Line breaks
            "。",        # Chinese/Japanese period
            "。",        # Alternative Chinese period
            "！",        # Chinese exclamation
            "？",        # Chinese question
            ".",         # Regular period
            "!",         # Exclamation
            "?",         # Question mark
            "；",        # Chinese semicolon
            ";",         # Semicolon
            "，",        # Chinese comma
            ",",         # Comma
            " ",         # Space
            ""           # Character level fallback
        ]
    )
    
    chunks = text_splitter.split_documents(pages)
    
    # Step 4: Format output with preserved structure
    final_output = []
    for i, chunk in enumerate(chunks):
        text = chunk.page_content.strip()
        
        # Detect if chunk contains markdown-like structure
        has_heading = bool(re.search(r'^#+\s', text, re.MULTILINE))
        has_list = bool(re.search(r'^\s*[-•*]\s', text, re.MULTILINE))
        has_code = bool(re.search(r'`+', text))
        
        final_output.append({
            "chunk_id": i + 1,
            "text": text,
            "metadata": {
                "source_file": file_path,
                "page_number": chunk.metadata.get("page", 0) + 1,  # PyMuPDF counts from 0
                "has_heading": has_heading,
                "has_list": has_list,
                "has_code": has_code,
            }
        })
        
    print(f"Chunked into {len(final_output)} chunks with structure preservation.")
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
