import requests
import json
import sseclient

def run_test():
    url = "http://localhost:8000/chat/stream"
    history = []
    
    # 1. Straightforward
    print("\n\n--- 1. STRAIGHTFORWARD ---")
    data = {"query": "What is the claims phone number?", "history": history}
    response = requests.post(url, json=data, stream=True)
    if response.status_code != 200:
        print(f"Error: {response.text}")
        return
        
    client = sseclient.SSEClient(response)
    for event in client.events():
        if event.data:
            d = json.loads(event.data)
            if d.get("type") == "text":
                print(d["content"], end="")
            elif d.get("type") == "badge":
                print(f"[BADGE: {d['data']['tier']} | {d['data']['claim_text']}]", end="")
    
    # 2. Trap
    print("\n\n--- 2. TRAP ---")
    data = {"query": "Does Auto insurance cover cosmetic dental inside a taxi?", "history": history}
    response = requests.post(url, json=data, stream=True)
    
    client = sseclient.SSEClient(response)
    for event in client.events():
        if event.data:
            d = json.loads(event.data)
            if d.get("type") == "text":
                print(d["content"], end="")
            elif d.get("type") == "badge":
                print(f"[BADGE = {d['data']['tier']}]", end="")
                
if __name__ == "__main__":
    run_test()
