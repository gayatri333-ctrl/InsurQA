import os
import chromadb
from chromadb.config import Settings
from sentence_transformers import SentenceTransformer
import sqlite3
import uuid

class VectorStoreDB:
    def __init__(self, db_dir="backend/data/db"):
        os.makedirs(db_dir, exist_ok=True)
        self.chroma_client = chromadb.PersistentClient(path=os.path.join(db_dir, "chroma"))
        self.collection = self.chroma_client.get_or_create_collection(name="insurance_policies")
        self.embed_model = SentenceTransformer("all-MiniLM-L6-v2")
        
        # SQLite for metadata constraint tracking (very helpful for evaluation queries)
        self.sqlite_conn = sqlite3.connect(os.path.join(db_dir, "metadata.db"), check_same_thread=False)
        self.setup_sqlite()
        
    def setup_sqlite(self):
        c = self.sqlite_conn.cursor()
        c.execute('''
            CREATE TABLE IF NOT EXISTS chunks (
                chunk_id TEXT PRIMARY KEY,
                source_doc TEXT,
                section_id TEXT,
                parent_section_title TEXT,
                page_number INTEGER,
                text TEXT
            )
        ''')
        self.sqlite_conn.commit()
        
    def add_chunks(self, chunks):
        if not chunks: return
        
        texts = [chunk.text for chunk in chunks]
        metadatas = [{
            "source_doc": chunk.source_doc,
            "section_id": str(chunk.section_id),
            "parent_section_title": str(chunk.parent_section_title),
            "page_number": int(chunk.page_number)
        } for chunk in chunks]
        
        ids = [str(uuid.uuid4()) for _ in chunks]
        
        embeddings = self.embed_model.encode(texts).tolist()
        
        self.collection.add(
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
            ids=ids
        )
        
        c = self.sqlite_conn.cursor()
        for i in range(len(chunks)):
            c.execute(
                "INSERT OR REPLACE INTO chunks (chunk_id, source_doc, section_id, parent_section_title, page_number, text) VALUES (?, ?, ?, ?, ?, ?)",
                (ids[i], metadatas[i]['source_doc'], metadatas[i]['section_id'], metadatas[i]['parent_section_title'], metadatas[i]['page_number'], texts[i])
            )
        self.sqlite_conn.commit()
