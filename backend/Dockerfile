FROM python:3.11-slim

WORKDIR /app

# Install system dependencies necessary for PyTorch and ChromaDB build if needed
RUN apt-get update && apt-get install -y build-essential curl && rm -rf /var/lib/apt/lists/*

# Install python dependencies first to cache them
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the application
COPY . .

# Expose FastAPI port
EXPOSE 8000

# Run the API
CMD ["python", "main.py"]
