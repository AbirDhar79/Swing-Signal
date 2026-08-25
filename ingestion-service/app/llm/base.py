from abc import ABC, abstractmethod
from typing import Optional

from app.llm.schemas import ExtractedEvent


class Tier2ExtractionProvider(ABC):
    """Interface for the cheap/fast structured-extraction LLM (DeepSeek/Qwen in
    production). Swap the mock for a real implementation by adding a new class
    here and wiring it in factory.py - callers never change.
    """

    @abstractmethod
    async def extract(
        self,
        raw_text: str,
        hint_ticker: Optional[str],
        category: Optional[str],
    ) -> ExtractedEvent:
        ...


class OCRProvider(ABC):
    """Interface for the vision/layout-aware OCR engine (Qwen-VL/LlamaParse in
    production) used for scanned PDFs that PyMuPDF cannot extract text from.
    """

    @abstractmethod
    async def extract_text(self, pdf_bytes: bytes) -> str:
        ...
