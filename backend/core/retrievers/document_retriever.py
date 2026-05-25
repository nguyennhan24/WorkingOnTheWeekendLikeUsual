from core.storage.qdrant_client import QdrantManager


class RetrieverPipeline:
    def __init__(self, qdrant_manager: QdrantManager, collection_name: str):
        self.db = qdrant_manager
        self.collection_name = collection_name

    def search(self, query: str, top_k: int = 5, filter_doc_ids: list[str] = None) -> list[dict]:
        return self.db.search(
            collection_name=self.collection_name,
            query=query,
            top_k=top_k,
            filter_doc_ids=filter_doc_ids,
        )

    def get_context(self, query: str, top_k: int = 5) -> str:
        return self.format_results(self.search(query, top_k))

    def format_results(self, raw_results: list[dict]) -> str:
        """Format retrieval results with structure hints for LLM markdown rendering"""
        if not raw_results:
            return ""
            
        formatted_context = "## 📚 Retrieved Documents Context\n\n"

        print(f"\n[RETRIEVER LOG] Found {len(raw_results)} chunks for query.")

        for index, result in enumerate(raw_results, 1):
            text = result["text"].strip()
            score = result["score"]
            metadata = result.get("metadata", {})
            page = metadata.get("page_number", metadata.get("page", "N/A"))
            has_heading = metadata.get("has_heading", False)
            has_list = metadata.get("has_list", False)
            
            print(f"  [{index}] score={score:.4f} | page={page}")
            print(f"  preview: {text[:100]}...\n")

            # Build source indicator with structure hints
            filename = metadata.get("filename", "Tài liệu")
            source_indicator = f"### Source {index}: {filename} (Page {page})"
            if has_heading or has_list:
                source_indicator += " [Structured Content]"
            
            formatted_context += f"{source_indicator}\n"
            
            # Add quality indicator
            quality = "High" if score > 0.7 else "Medium" if score > 0.5 else "Low"
            formatted_context += f"**Relevance: {quality}** ({score:.2f})\n\n"
            
            # Include the actual text with proper formatting
            formatted_context += f"{text}\n\n"
            
            # Add separator between sources
            if index < len(raw_results):
                formatted_context += "---\n\n"

        return formatted_context.strip()
