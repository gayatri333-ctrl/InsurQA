import os
import json
import random

DIR = "backend/data/policies"
EVAL_FILE = "backend/data/eval_set.json"

def generate_evals():
    if not os.path.exists(DIR):
        print(f"Directory {DIR} does not exist. Run generate_dummy_policies.py first.")
        return

    files = [f for f in os.listdir(DIR) if f.endswith(".pdf")]
    
    if not files:
        print(f"No PDFs found in {DIR}.")
        return

    eval_set = []
    
    # 1. Straightforward
    # E.g., What is the claims phone number? What is the deadline to report claims?
    for i in range(12):
        doc = random.choice(files)
        q_type = random.choice(["phone", "deadline"])
        if q_type == "phone":
            q = "What phone number should I call to speak with a claims adjuster?"
            ans = "1-800-555-0199"
        else:
            q = "How many days do I have to report a claim after the incident?"
            ans = "30 days"
            
        eval_set.append({
            "id": f"eval_st_{i}",
            "category": "straightforward",
            "question": q,
            "expected_answer_contains": ans,
            "expected_source_doc": doc,
            "should_be_answerable": True
        })

    # 2. Synthesis / Specific rules
    # E.g., exclusions based on policy type. 
    for i in range(12):
        doc = random.choice(files)
        p_type = doc.split("_")[2] # policy_{company}_{type}_{year}
        if p_type == "health":
            q = "Are experimental medical treatments covered under this policy?"
            ans = "not covered unless pre-authorized"
        elif p_type == "home":
            q = "Does this policy cover damage from earthquakes by default?"
            ans = "require separate endorsements"
        elif p_type == "auto":
            q = "Can I use my vehicle as a taxi or rideshare?"
            ans = "voids this policy"
        else: # life
            q = "Are acts of war covered?"
            ans = "strictly excluded"
            
        eval_set.append({
            "id": f"eval_syn_{i}",
            "category": "synthesis",
            "question": q,
            "expected_answer_contains": ans,
            "expected_source_doc": doc,
            "should_be_answerable": True
        })

    # 3. Trap
    # E.g., Ask an auto question to a health policy. Or a health question to an auto policy.
    for i in range(12):
        doc = random.choice(files)
        p_type = doc.split("_")[2]
        
        trap_qs = []
        if p_type != "health":
            trap_qs.append("Does this policy cover cosmetic dental implants performed abroad?")
        if p_type != "auto":
            trap_qs.append("Is there coverage if my vehicle is used as a taxi?")
        if p_type != "home":
            trap_qs.append("Are floods and earthquakes covered without endorsements?")
            
        q = random.choice(trap_qs)
            
        eval_set.append({
            "id": f"eval_trap_{i}",
            "category": "trap",
            "question": q,
            "expected_answer_contains": None,
            "expected_source_doc": None,
            "should_be_answerable": False
        })
        
    os.makedirs(os.path.dirname(EVAL_FILE), exist_ok=True)
    with open(EVAL_FILE, "w") as f:
        json.dump(eval_set, f, indent=2)
        
    print(f"Generated {len(eval_set)} eval questions to {EVAL_FILE}")

if __name__ == "__main__":
    generate_evals()
