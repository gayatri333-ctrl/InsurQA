# Insurance RAG System

A production-grade, full-stack Retrieval-Augmented Generation system designed for processing complex insurance policies. It features a unique hallucination-detection layer leveraging a local cross-encoder NLI model to independently verify and confidently score every LLM-generated claim.

## Architecture

1. **Ingestion**: `pdfplumber` for section-based chunking; `sentence-transformers` for embedding generation.
2. **Metadata & Storage**: `ChromaDB` for vector retrieval; `SQLite` for constraint and metadata management.
3. **Hybrid Retrieval**: Combines top-k Vector Search with BM25 keyword search, resolving ranks via Reciprocal Rank Fusion.
4. **Generation**: `Anthropic Claude 3.5 Sonnet` explicitly instructed to output structured answers containing inline `[chunk_{id}]` markers.
5. **Verification**: 
   - Uses `cross-encoder/nli-deberta-v3-base` to detect entailment between the generated claim and raw citation source.
   - Calculates a combined weighted 0-100 confidence score based on citation validity (15%), retrieval rank score (25%), and NLI entailment probability (60%).
6. **API Structure**: A clean FastAPI layer bridging the UI to core execution classes.
7. **Frontend**: A bold, "Brutalist" React application using Vite/Tailwind, stripping away fluff in favor of high-contrast layouts.

## How to Run

### Backend
1. Ensure API keys are set: `export ANTHROPIC_API_KEY="sk-..."` (or `$env:ANTHROPIC_API_KEY="..."` on Windows).
2. Install Python dependencies: `pip install -r backend/requirements.txt`
3. Generate synthetic docs: `python generate_dummy_policies.py`
4. Ingest docs: `cd backend && python ingest.py --docs data/policies`
5. Start server: `cd backend && python main.py` (Starts on `http://localhost:8000`)

### Frontend
1. Setup: `cd frontend && npm install`
2. Start Dev Build: `npm run dev`

### Evaluation Harness
From the `backend` directory, run:
`python eval.py`
This triggers the local LLM and NLI models against a 30-question curated eval set containing *trap questions* to stress-test the hallucination flagger.

**Summary of Eval Logic**:
The harness measures the recall capacity of the system to identify unverified claims in trap questions. Proper RAG limits generation against bad assumptions—by bucketing uncertain information into Low-Confidence tiers.


## Prerequisites

Before running InsurQA, ensure the following tools and credentials are available:

- Python 3 with pip for backend setup.
- Node.js and npm for frontend setup.
- An Anthropic API key for accessing the Claude API.
- Git for cloning and managing the repository.

## Security Notes

- Never commit API keys, passwords, or other sensitive credentials to the repository.
- Store API keys securely using environment variables.
- Do not share your Anthropic API key publicly.
- Keep sensitive configuration files out of version control.
- Review your changes before pushing them to GitHub to ensure no secrets are exposed.

