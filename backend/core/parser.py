import pdfplumber
import re
from typing import List, Dict, Any

class Chunk:
    def __init__(self, text: str, source_doc: str, section_id: str, parent_section_title: str, page_number: int):
        self.text = text
        self.source_doc = source_doc
        self.section_id = section_id
        self.parent_section_title = parent_section_title
        self.page_number = page_number

def parse_pdf(file_path: str) -> List[Chunk]:
    chunks = []
    doc_name = file_path.split('/')[-1].split('\\')[-1]
    
    current_section_id = "0"
    current_section_title = "Document Start"
    current_text = ""
    last_page = 1
    
    # Matches patterns like "Section 1.0: Declarations"
    section_pattern = re.compile(r'^Section\s+([0-9\.]+):\s*(.*)', re.IGNORECASE)
    
    with pdfplumber.open(file_path) as pdf:
        for i, page in enumerate(pdf.pages):
            text = page.extract_text()
            if not text:
                continue
            
            lines = text.split('\n')
            for line in lines:
                line_clean = line.strip()
                if not line_clean:
                    continue
                match = section_pattern.search(line_clean)
                if match:
                    # Avoid chunking on tiny sentences that just happen to match
                    if current_text.strip():
                        chunks.append(Chunk(
                            text=current_text.strip(),
                            source_doc=doc_name,
                            section_id=current_section_id,
                            parent_section_title=current_section_title,
                            page_number=last_page
                        ))
                    current_section_id = match.group(1).strip()
                    current_section_title = match.group(2).strip()
                    current_text = line_clean + "\n"
                    last_page = i + 1
                else:
                    current_text += line_clean + " "
                    
    # Save the final accumulated text chunk
    if current_text.strip():
        chunks.append(Chunk(
            text=current_text.strip(),
            source_doc=doc_name,
            section_id=current_section_id,
            parent_section_title=current_section_title,
            page_number=last_page
        ))
        
    return chunks
