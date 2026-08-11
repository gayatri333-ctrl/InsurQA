from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import time

app = FastAPI(title="Insurance RAG API (MOCK)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class QueryRequest(BaseModel):
    query: str

@app.post("/ingest")
def ingest_docs():
    time.sleep(1)
    return {"message": "Ingestion triggered and completed."}
    
@app.post("/query")
def query_rag(request: QueryRequest):
    time.sleep(1) # simulate processing
    return {
        "query": request.query,
        "answer": "This is a dummy response. The actual models are currently downloading in the background. Based on the mock policy [chunk_123], the liability limit is $50,000.",
        "verified_claims": [
            {
                "claim_text": "The liability limit is $50,000.",
                "cited_chunk_id": "chunk_123",
                "confidence_score": 95.5,
                "tier": "High",
                "nli_results": {"entailment_prob": 0.99, "contradiction_prob": 0.01, "neutral_prob": 0.0},
                "retrieval_score": 88.0,
                "chunk_text_excerpt": "Section 2.0: Liability Coverage... The maximum limit of liability is $50,000."
            }
        ]
    }
    
@app.get("/documents")
def list_documents():
    return [{"filename": "policy_acme_auto_2023_1.pdf", "chunks": 12}, {"filename": "policy_zenith_home_2024.pdf", "chunks": 8}]

@app.get("/chunk/{chunk_id}")
def get_chunk(chunk_id: str):
    return {
        "chunk_id": chunk_id,
        "source_doc": "policy_acme_auto_2023_1.pdf",
        "section_id": "2",
        "parent_section_title": "Liability Coverage",
        "page_number": 1,
        "text": "Section 2.0: Liability Coverage. The maximum limit of liability for Liability is $50,000."
    }

@app.get("/eval/run")
def run_eval():
    time.sleep(1)
    return {
        "total_evals": 30,
        "trap_detection_hit_rate": 0.9,
        "results": [
            {"id": "eval_1", "question": "Mock?", "answer": "Mock Answer", "claims_confidence": ["High"]}
        ]
    }

if __name__ == "__main__":
    uvicorn.run("mock_main:app", host="0.0.0.0", port=8000, reload=False)
