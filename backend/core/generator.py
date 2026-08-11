import os
import re
import re
import json
from typing import List, Dict, Any, Tuple
from anthropic import Anthropic

class RAGGenerator:
    def __init__(self):
        # ANTHROPIC_API_KEY should be set in .env
        self.api_key = os.environ.get("ANTHROPIC_API_KEY")
        
    def generate(self, query: str, retrieved_chunks: List[Dict[str, Any]]) -> Tuple[str, List[Dict[str, str]]]:
        if not self.api_key or self.api_key == "your_api_key_here_do_not_commit":
            return "ERROR: Application misconfigured. The ANTHROPIC_API_KEY environment variable is missing or invalid. Please check the backend/.env file and restart the server.", []
            
        # Initialize client here to catch runtime missing keys immediately before query
        client = Anthropic(api_key=self.api_key)
            
        # Formulate context
        context_str = ""
        for chunk in retrieved_chunks:
            context_str += f"[chunk_{chunk['chunk_id']}]\nMetadata: {chunk['metadata']}\n{chunk['text']}\n\n"
            
        prompt = f"""You are an insurance policy assistant. Answer the user's question based ONLY on the provided chunks.
If the retrieved chunks don't support an answer, say so explicitly rather than guessing. 
CRITICAL HARD REQUIREMENT: Every single factual claim in your answer MUST be immediately followed by an inline citation referencing the specific chunk ID it came from.
Format citations exactly like this: [chunk_<ID>].

Context Chunks:
{context_str}

Question: {query}
"""
        response = client.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=1024,
            messages=[{"role": "user", "content": prompt}]
        )
        
        answer = response.content[0].text
        
        # Parse out into {claim_text, cited_chunk_id}
        claims = self.parse_claims(answer)
        
        return answer, claims

    def parse_claims(self, answer_text: str) -> List[Dict[str, str]]:
        claims = []
        # Find all occurrences of [chunk_ID]
        pattern = r'(.*?)(?:\[chunk_([a-zA-Z0-9\-]+)\])'
        matches = re.finditer(pattern, answer_text)
        
        for match in matches:
            claim_text = match.group(1).strip()
            # Clean up leading punctuation or newlines
            claim_text = re.sub(r'^[\n\.\,\s]+', '', claim_text)
            chunk_id = match.group(2).strip()
            
            claims.append({
                "claim_text": claim_text,
                "cited_chunk_id": chunk_id
            })
            
        return claims

    def generate_stream(self, query: str, history: List[Dict[str, str]], retrieved_chunks: List[Dict[str, Any]], scorer):
        if not self.api_key or self.api_key == "your_api_key_here_do_not_commit":
            yield f'data: {json.dumps({"type": "error", "content": "Anthropic API key missing"})}\n\n'
            return
            
        client = Anthropic(api_key=self.api_key)
        
        context_str = ""
        for chunk in retrieved_chunks:
            context_str += f"[chunk_{chunk['chunk_id']}]\nMetadata: {chunk['metadata']}\n{chunk['text']}\n\n"
            
        system_prompt = f"""You are an insurance policy assistant. Answer the user's question based ONLY on the provided chunks.
If the retrieved chunks don't support an answer, say so explicitly rather than guessing. 
CRITICAL HARD REQUIREMENT: Every single factual claim in your answer MUST be immediately followed by an inline citation referencing the specific chunk ID it came from.
Format citations exactly like this: [chunk_<ID>].

Context Chunks:
{context_str}"""

        prompt = system_prompt + f"\n\nQuestion: {query}"
        
        messages = []
        for m in history:
            messages.append({"role": m["role"], "content": m["content"]})
        messages.append({"role": "user", "content": prompt})

        stream = client.messages.create(
            model="claude-3-5-sonnet-20241022",
            max_tokens=1024,
            messages=messages,
            stream=True
        )
        
        full_text = ""
        processed_matches = 0
        
        for event in stream:
            if event.type == "content_block_delta":
                delta_text = event.delta.text
                full_text += delta_text
                # yield text to frontend immediately
                yield f'data: {json.dumps({"type": "text", "content": delta_text})}\n\n'
                
                # Check for completed [chunk_] citations safely
                # Find all occurrences in full_text
                pattern = r'(.*?)(?:\[chunk_([a-zA-Z0-9\-]+)\])'
                matches = list(re.finditer(pattern, full_text))
                
                # If there's a new match we haven't processed yet
                while processed_matches < len(matches):
                    match = matches[processed_matches]
                    claim_text = match.group(1).strip()
                    claim_text = re.sub(r'^[\n\.\,\s]+', '', claim_text)
                    chunk_id = match.group(2).strip()
                    
                    # Resolve Confidence inline immediately
                    claim_payload = [{"claim_text": claim_text, "cited_chunk_id": chunk_id}]
                    verifiedList = scorer.compute_confidence(claim_payload, retrieved_chunks)
                    if verifiedList:
                        v = verifiedList[0]
                        v["match_index"] = processed_matches
                        # Inject retrieval score
                        for chunk in retrieved_chunks:
                            if chunk['chunk_id'] == chunk_id:
                                v["retrieval_score"] = chunk.get("retrieval_score", chunk.get("score", 0.0))
                                break
                        yield f'data: {json.dumps({"type": "badge", "data": v})}\n\n'
                        
                    processed_matches += 1
                    
        yield f'data: {json.dumps({"type": "done"})}\n\n'

