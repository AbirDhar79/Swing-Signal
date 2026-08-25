"""Real PyMuPDF-based text extraction (no mock - this library is free and
local). Digital PDFs extract in well under 10ms; near-empty extraction is
used as the heuristic for routing to the OCR provider instead.
"""

import fitz  # PyMuPDF


def extract_text_from_pdf(pdf_bytes: bytes) -> tuple[str, bool]:
    """Returns (text, is_scanned). is_scanned=True means the text layer was
    empty/near-empty and the caller should route to an OCR provider.
    """
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    try:
        parts = [page.get_text() for page in doc]
    finally:
        doc.close()

    text = "\n".join(parts).strip()
    is_scanned = len(text) < 20
    return text, is_scanned
