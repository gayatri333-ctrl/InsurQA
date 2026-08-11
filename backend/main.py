from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import os
import glob
from dotenv import load_dotenv
from core.vectorstore import VectorStoreDB
from core.retriever import HybridRetriever
from core.generator import RAGGenerator
from core.verification import HallucinationScorer
from typing import List, Optional, Dict

app = FastAPI(title="Insurance RAG API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

vstore = None
retriever = None
generator = None
scorer = None

@app.on_event("startup")
def startup_event():
    load_dotenv()
    global vstore, retriever, generator, scorer
    vstore = VectorStoreDB()
    retriever = HybridRetriever(vstore)
    generator = RAGGenerator()
    scorer = HallucinationScorer()
    print("Startup complete. System ready.")

class QueryRequest(BaseModel):
    query: str
    
class StreamRequest(BaseModel):
    query: str
    history: List[Dict[str, str]] = []
    scope: str = "All documents"

@app.post("/ingest")
def ingest_docs():
    os.system("cd .. && python backend/ingest.py --docs backend/data/policies")
    global vstore, retriever
    vstore = VectorStoreDB()
    retriever = HybridRetriever(vstore)
    return {"message": "Ingestion triggered and completed."}
    
@app.post("/query")
def query_rag(request: QueryRequest):
    chunks = retriever.retrieve(request.query)
    answer, claims = generator.generate(request.query, chunks)
    verified_claims = scorer.compute_confidence(claims, chunks)
    
    return {
        "query": request.query,
        "answer": answer,
        "verified_claims": verified_claims,
    }
    
@app.post("/chat/stream")
def chat_stream(request: StreamRequest):
    chunks = retriever.retrieve(request.query, scope=request.scope)
    
    # We want to use fastapi StreamingResponse
    def sse_generator():
        for sse_event in generator.generate_stream(request.query, request.history, chunks, scorer):
            yield sse_event
            
    return StreamingResponse(sse_generator(), media_type="text/event-stream")

@app.get("/documents")
def list_documents():
    c = vstore.sqlite_conn.cursor()
    c.execute("SELECT source_doc, COUNT(chunk_id) FROM chunks GROUP BY source_doc")
    rows = c.fetchall()
    return [{"filename": r[0], "chunks": r[1]} for r in rows]

@app.get("/chunk/{chunk_id}")
def get_chunk(chunk_id: str):
    c = vstore.sqlite_conn.cursor()
    c.execute("SELECT source_doc, section_id, parent_section_title, page_number, text FROM chunks WHERE chunk_id = ?", (chunk_id,))
    row = c.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Chunk not found")
    return {
        "chunk_id": chunk_id,
        "source_doc": row[0],
        "section_id": row[1],
        "parent_section_title": row[2],
        "page_number": row[3],
        "text": row[4]
    }

@app.get("/eval/run")
def run_eval():
    os.system("python eval.py")
    if os.path.exists("eval_report.json"):
        import json
        with open("eval_report.json", "r") as f:
            return json.load(f)
    return {"error": "Eval report not found"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
