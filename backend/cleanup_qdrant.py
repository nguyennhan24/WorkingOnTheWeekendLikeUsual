"""Clean up orphaned vectors in Qdrant that don't belong to any active document in Postgres."""
import os
from dotenv import load_dotenv
load_dotenv()

from app.db import SessionLocal
from app.models import DocumentRecord
from core.storage.qdrant_client import QdrantManager
from qdrant_client.http import models

def cleanup_qdrant():
    print("Connecting to Database...")
    db = SessionLocal()
    
    # Get all valid document IDs from DB
    valid_docs = db.query(DocumentRecord.id).all()
    valid_doc_ids = [doc.id for doc in valid_docs]
    print(f"Found {len(valid_doc_ids)} valid documents in Postgres.")
    
    collection = os.getenv("QDRANT_COLLECTION", "rag_documents")
    qdrant = QdrantManager(
        host=os.getenv("QDRANT_HOST", "localhost"),
        port=int(os.getenv("QDRANT_PORT", "6333")),
    )
    
    try:
        stats = qdrant.client.get_collection(collection)
        print(f"Qdrant collection '{collection}' has {stats.points_count} points.")
        
        # We want to delete points where doc_id is NOT in valid_doc_ids
        # Since Qdrant doesn't have a direct "NOT IN" MatchAny (it has MatchExcept but it's easier to just match what we don't want)
        # Actually, Qdrant has MatchExcept: models.MatchExcept(**{"except": valid_doc_ids})
        
        if not valid_doc_ids:
            print("No valid documents found. Deleting ALL points in Qdrant!")
            filter_to_delete = models.Filter() # Empty filter = match all? No, need a match.
            # Better to just clear the collection
            qdrant.client.delete_collection(collection)
            qdrant.create_collection(collection)
            print("Collection cleared.")
        else:
            print("Deleting orphaned vectors...")
            filter_to_delete = models.Filter(
                must_not=[
                    models.FieldCondition(
                        key="doc_id",
                        match=models.MatchAny(any=valid_doc_ids)
                    )
                ]
            )
            
            result = qdrant.client.delete(
                collection_name=collection,
                points_selector=models.FilterSelector(filter=filter_to_delete)
            )
            print(f"Delete operation result: {result.status}")
            
        stats_after = qdrant.client.get_collection(collection)
        print(f"Qdrant collection '{collection}' NOW has {stats_after.points_count} points.")
        
    except Exception as e:
        print(f"Error during cleanup: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    cleanup_qdrant()
