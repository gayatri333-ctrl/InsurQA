import os
import sqlite3
from typing import List, Dict, Any
from rank_bm25 import BM25Okapi
from core.vectorstore import VectorStoreDB

class HybridRetriever:
    def __init__(self, vstore: VectorStoreDB):
        self.vstore = vstore
        self.bm25 = None
        self.chunk_map = {} # Maps logical index to chunk metadata
        self.build_bm25_index()

    def build_bm25_index(self):
        c = self.vstore.sqlite_conn.cursor()
        c.execute("SELECT chunk_id, source_doc, section_id, parent_section_title, page_number, text FROM chunks")
        rows = c.fetchall()
        
        corpus = []
        for idx, row in enumerate(rows):
            chunk_id, source_doc, section_id, parent_section_title, page_number, text = row
            self.chunk_map[idx] = {
                "chunk_id": chunk_id,
                "source_doc": source_doc,
                "section_id": section_id,
                "parent_section_title": parent_section_title,
                "page_number": page_number,
                "text": text
            }
            # Simple tokenization by whitespace
            corpus.append(text.lower().split())
            
        if corpus:
            self.bm25 = BM25Okapi(corpus)

    def retrieve(self, query: str, top_k: int = 6, scope: str = "All documents") -> List[Dict[str, Any]]:
        # 1. Vector Search
        query_emb = self.vstore.embed_model.encode([query]).tolist()
        
        filter_dict = None
        if scope != "All documents":
            filter_dict = {"source_doc": scope}
            
        vector_results = self.vstore.collection.query(
            query_embeddings=query_emb,
            n_results=top_k * 2, # get more to fuse
            where=filter_dict
        )
        
        vector_scores = {}
        # chromadb returns distances (lower is better for L2, but we'll invert it for RRF)
        # assuming L2 distance
        v_ids = vector_results['ids'][0]
        v_dists = vector_results['distances'][0]
        v_metas = vector_results['metadatas'][0]
        v_texts = vector_results['documents'][0]
        
        for rank, (chunk_id, dist, meta, text) in enumerate(zip(v_ids, v_dists, v_metas, v_texts)):
            # Store inverse rank for RRF
            vector_scores[chunk_id] = {
                "rank": rank + 1,
                "meta": meta,
                "text": text,
                "vector_distance": dist
            }
            
        # 2. BM25 Search
        bm25_scores_map = {}
        if self.bm25:
            tokenized_query = query.lower().split()
            # Get raw scores
            bm25_scores_raw = self.bm25.get_scores(tokenized_query)
            
            # Sort by score descending
            top_bm25_indices = sorted(range(len(bm25_scores_raw)), key=lambda i: bm25_scores_raw[i], reverse=True)
            
            rank = 0
            for idx in top_bm25_indices:
                if rank >= top_k * 2: break
                chunk = self.chunk_map[idx]
                score = bm25_scores_raw[idx]
                if score > 0:
                    if scope != "All documents" and chunk["source_doc"] != scope:
                        continue
                    bm25_scores_map[chunk["chunk_id"]] = {
                        "rank": rank + 1,
                        "meta": {
                            "source_doc": chunk["source_doc"],
                            "section_id": chunk["section_id"],
                            "parent_section_title": chunk["parent_section_title"],
                            "page_number": chunk["page_number"]
                        },
                        "text": chunk["text"],
                        "bm25_raw": score
                    }
                    rank += 1

        # 3. Reciprocal Rank Fusion (RRF)
        k_rrf = 60
        fusion_scores = {}
        
        all_ids = set(vector_scores.keys()).union(set(bm25_scores_map.keys()))
        for cid in all_ids:
            score = 0.0
            if cid in vector_scores:
                score += 1.0 / (k_rrf + vector_scores[cid]["rank"])
            if cid in bm25_scores_map:
                score += 1.0 / (k_rrf + bm25_scores_map[cid]["rank"])
                
            fusion_scores[cid] = score
            
        # Sort by fusion score
        ranked_ids = sorted(fusion_scores.keys(), key=lambda x: fusion_scores[x], reverse=True)[:top_k]
        
        # Package results
        results = []
        for cid in ranked_ids:
            # We need to construct the final chunk representation
            # It might be in vector_scores or bm25_scores
            source = vector_scores.get(cid) or bm25_scores_map.get(cid)
            
            # For the hallucination scorer, we want to expose some absolute "retrieval similarity score".
            # For vector distance (L2), lower is better. We can invert it roughly, or just pass the fusion score. 
            # The spec says: "retrieval similarity score (low similarity = weaker grounding)". 
            # We'll normalize the RRF score to 0-100 since it's an abstract rank-based score, 
            # or pass the fusion score. Actually, a max RRF score is 2/61 (approx 0.032).
            # Let's map fusion_score to a 0-100 scale.
            max_possible = 2.0 / (k_rrf + 1)
            normalized_score = (fusion_scores[cid] / max_possible) * 100
            
            results.append({
                "chunk_id": cid,
                "text": source["text"],
                "metadata": source["meta"],
                "retrieval_score": round(normalized_score, 2)
            })
            
        return results
