import pdfplumber
from sumy.parsers.plaintext import PlaintextParser
from sumy.nlp.tokenizers import Tokenizer
from sumy.summarizers.lex_rank import LexRankSummarizer

# Function to summarize text
def summarize_text(text, sentences_count=5):
    parser = PlaintextParser.from_string(text, Tokenizer("english"))
    summarizer = LexRankSummarizer()
    summary = summarizer(parser.document, sentences_count)
    
    summarized_text = "\n".join(str(sentence) for sentence in summary)
    return summarized_text

# Extract text from PDF
pdf_path = 'react-developer-2-resume-example 2.pdf'
text_from_pdf = ""

with pdfplumber.open(pdf_path) as pdf:
    for page_num, page in enumerate(pdf.pages):
        text = page.extract_text()

        if text:
            text_from_pdf += text + "\n"

# Generate the summary (change sentences_count if needed)
summary = summarize_text(text_from_pdf, sentences_count=5)

# Print only the summary
print("PDF Summary:\n", summary)
