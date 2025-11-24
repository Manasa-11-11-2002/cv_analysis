import pdfplumber

pdf_path = 'react-developer-2-resume-example 2.pdf'

text_from_pdf = ""

with pdfplumber.open(pdf_path) as pdf:
    for page_num, page in enumerate(pdf.pages):
        text = page.extract_text()
        
        text_from_pdf += f"\n\n--- Page {page_num + 1} ---\n\n"
        
        if text:
            text_from_pdf += text
        else:
            text_from_pdf += "[No text found on this page]"

print("Extracted Text from PDF:\n", text_from_pdf)
