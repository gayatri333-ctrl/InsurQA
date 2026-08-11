import os
import random
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

DIR = "backend/data/policies"
os.makedirs(DIR, exist_ok=True)

POLICIES = [
    ("Auto", ["Collision", "Comprehensive", "Liability", "Uninsured Motorist"]),
    ("Home", ["Dwelling", "Personal Property", "Liability", "Loss of Use"]),
    ("Health", ["In-network Care", "Out-of-network Care", "Prescription", "Emergency"]),
    ("Life", ["Term Life", "Whole Life", "Beneficiaries", "Accidental Death"])
]

COMPANIES = ["Acme", "Zenith", "Apex", "Guardian", "Pioneer"]

def generate_policy(filename, p_type, coverages, company, year):
    c = canvas.Canvas(os.path.join(DIR, filename), pagesize=letter)
    width, height = letter
    y = height - 50

    def draw_text(text, bold=False, size=12):
        nonlocal y
        if bold:
            c.setFont("Helvetica-Bold", size)
        else:
            c.setFont("Helvetica", size)
        c.drawString(50, y, text)
        y -= (size + 5)
        if y < 50:
            c.showPage()
            y = height - 50

    draw_text(f"{company} {p_type} Insurance Policy {year}", bold=True, size=18)
    draw_text("Document ID: " + filename)
    y -= 20

    section_idx = 1
    
    # Section 1: Declarations
    draw_text(f"Section {section_idx}.0: Declarations", bold=True, size=14)
    y -= 10
    draw_text(f"This policy provides {p_type.lower()} coverage for the insured period.")
    deductible = random.choice([500, 1000, 2000, 5000])
    draw_text(f"Standard Deductible: ${deductible}")
    y -= 20
    section_idx += 1

    # Section 2: Coverage definitions
    for cov in coverages:
        draw_text(f"Section {section_idx}.0: {cov} Coverage", bold=True, size=14)
        y -= 10
        limit = random.choice([10000, 50000, 100000, 500000])
        draw_text(f"The maximum limit of liability for {cov} is ${limit}.")
        draw_text(f"This section details the conditions under which {cov.lower()}")
        draw_text(f"expenses will be reimbursed by {company}.")
        y -= 20
        section_idx += 1
        
    # Section 3: Exclusions
    draw_text(f"Section {section_idx}.0: General Exclusions", bold=True, size=14)
    y -= 10
    draw_text(f"{company} will not pay for any loss intentionally caused by the insured.")
    draw_text(f"Acts of war and nuclear hazards are strictly excluded.")
    if p_type == "Health":
        draw_text("Cosmetic dental implants performed abroad are strictly not covered.")
        draw_text("Experimental medical treatments are not covered unless pre-authorized.")
    elif p_type == "Home":
        draw_text("Flood and earthquake damage require separate endorsements.")
    elif p_type == "Auto":
        draw_text("Using the vehicle as a taxi/rideshare voids this policy.")
    y -= 20
    section_idx += 1

    draw_text(f"Section {section_idx}.0: Claims Process", bold=True, size=14)
    y -= 10
    draw_text("Claims must be reported within 30 days of the incident.")
    draw_text("Call 1-800-555-0199 to speak with a claims adjuster.")
    draw_text("Provide proof of loss forms and any police reports or medical records.")

    c.save()

if __name__ == "__main__":
    count = 0
    for i in range(20):
        p_type, coverages = random.choice(POLICIES)
        company = random.choice(COMPANIES)
        year = random.choice([2023, 2024, 2025])
        filename = f"policy_{company.lower()}_{p_type.lower()}_{year}_{i}.pdf"
        generate_policy(filename, p_type, coverages, company, year)
        count += 1
    print(f"Successfully generated {count} policy PDFs in {DIR}.")
