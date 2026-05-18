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
        formatted_context = ""

        print(f"\n[RETRIEVER LOG] Found {len(raw_results)} chunks for query.")

        for index, result in enumerate(raw_results, 1):
            text = result["text"]
            score = result["score"]
            metadata = result.get("metadata", {})
            page = metadata.get("page_number", metadata.get("page", "N/A"))

            print(f"  [{index}] score={score:.4f} | page={page}")
            print(f"  preview: {text[:100]}...\n")

            formatted_context += f"--- Nguồn tài liệu {index} (Trang {page}) ---\n{text}\n\n"

        return formatted_context.strip()
