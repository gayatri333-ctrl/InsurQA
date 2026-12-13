
import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer
from typing import List, Dict, Any


class HallucinationScorer:
    def __init__(self):
        self.model_name = "cross-encoder/nli-deberta-v3-base"
        self.tokenizer = AutoTokenizer.from_pretrained(self.model_name)
        self.model = AutoModelForSequenceClassification.from_pretrained(
            self.model_name
        )

    def check_claim(self, claim_text: str, chunk_text: str) -> Dict[str, Any]:
        features = self.tokenizer(
            claim_text,
            chunk_text,
            padding=True,
            truncation=True,
            return_tensors="pt"
        )

        with torch.no_grad():
            scores = self.model(**features).logits

        probs = torch.nn.functional.softmax(scores, dim=1)[0].tolist()

        # For cross-encoder/nli-deberta-v3-base:
        # 0 = CONTRADICTION, 1 = ENTAILMENT, 2 = NEUTRAL
        contradiction_prob = probs[0]
        entailment_prob = probs[1]
        neutral_prob = probs[2]

        return {
            "entailment_prob": entailment_prob,
            "contradiction_prob": contradiction_prob,
            "neutral_prob": neutral_prob
        }

    def compute_confidence(
        self,
        claims: List[Dict[str, str]],
        retrieved_chunks: List[Dict[str, Any]]
    ) -> List[Dict[str, Any]]:

        # Build map for fast chunk lookup
        chunk_map = {c['chunk_id']: c for c in retrieved_chunks}

        verified_claims = []

        for claim in claims:
            cid = claim['cited_chunk_id']
            claim_text = claim["claim_text"]

            # Citation validity (binary 15% gate)
            citation_valid = cid in chunk_map

            if not citation_valid:
                verified_claims.append({
                    "claim_text": claim_text,
                    "cited_chunk_id": cid,
                    "confidence_score": 20,
                    "tier": "Low",
                    "nli_results": None,
                    "retrieval_score": 0
                })
                continue

            chunk = chunk_map[cid]
            retrieval_score = chunk["retrieval_score"]

            # Entailment check
            nli = self.check_claim(claim_text, chunk["text"])
            ent_prob = nli["entailment_prob"]

            # Formula: 60% entailment, 25% retrieval, 15% citation valid
            score = (
                (ent_prob * 100 * 0.60)
                + (retrieval_score * 0.25)
                + (100 * 0.15)
            )
            score = min(score, 100)

            # Bucket into three tiers
            if score >= 75:
                tier = "High"
            elif score >= 40:
                tier = "Medium"
            else:
                tier = "Low"

            # Add ellipsis only when the text exceeds 150 characters
            chunk_text = chunk["text"]
            chunk_excerpt = (
                chunk_text[:150] + "..."
                if len(chunk_text) > 150
                else chunk_text
            )

            verified_claims.append({
                "claim_text": claim_text,
                "cited_chunk_id": cid,
                "confidence_score": round(score, 2),
                "tier": tier,
                "nli_results": nli,
                "retrieval_score": retrieval_score,
                "chunk_text_excerpt": chunk_excerpt
            })

        return verified_claims
