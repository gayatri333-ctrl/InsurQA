import argparse
import os
import glob
from core.parser import parse_pdf
from core.vectorstore import VectorStoreDB

def main():
    parser = argparse.ArgumentParser(description="Ingest PDF policies into the RAG system.")
    parser.add_argument("--docs", type=str, required=True, help="Path to the directory containing PDFs.")
    args = parser.parse_args()
    
    docs_dir = args.docs
    pdf_files = glob.glob(os.path.join(docs_dir, "*.pdf"))
    print(f"Found {len(pdf_files)} PDF files in {docs_dir}")
    
    vstore = VectorStoreDB()
    
    total_chunks = 0
    for pdf in pdf_files:
        print(f"Parsing {pdf}...")
        try:
            chunks = parse_pdf(pdf)
            vstore.add_chunks(chunks)
            print(f"  Ingested {len(chunks)} chunks.")
            total_chunks += len(chunks)
        except Exception as e:
            print(f"  Error parsing {pdf}: {e}")
            
    print(f"Ingestion complete. Total chunks: {total_chunks}")

if __name__ == "__main__":
    main()
