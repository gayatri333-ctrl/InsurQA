import json
import os
from core.vectorstore import VectorStoreDB
from core.retriever import HybridRetriever
from core.generator import RAGGenerator
from core.verification import HallucinationScorer

def run_eval():
    print("Loading eval set...")
    with open("data/eval_set.json", "r") as f:
        evals = json.load(f)
        
    vstore = VectorStoreDB()
    retriever = HybridRetriever(vstore)
    generator = RAGGenerator()
    scorer = HallucinationScorer()
    
    total = len(evals)
    correct_hallucination_flags = 0
    total_trap = 0
    
    results = []
    
    c = 0
    for item in evals:
        c += 1
        print(f"Evaluating {c}/{total}...")
        chunks = retriever.retrieve(item["question"])
        answer, claims = generator.generate(item["question"], chunks)
        verified = scorer.compute_confidence(claims, chunks)
        
        is_trap = item["category"] == "trap"
        if is_trap:
            total_trap += 1
            all_low = all(v["tier"] == "Low" for v in verified) if verified else True 
            if all_low:
                correct_hallucination_flags += 1
                
        results.append({
            "id": item["id"],
            "question": item["question"],
            "answer": answer,
            "claims_confidence": [v["tier"] for v in verified]
        })
        
    report = {
        "total_evals": total,
        "trap_detection_hit_rate": correct_hallucination_flags / (total_trap or 1),
        "results": results
    }
    
    with open("eval_report.json", "w") as f:
        json.dump(report, f, indent=2)
        
    print("Evaluation completed. Report saved to eval_report.json.")

if __name__ == "__main__":
    run_eval()
