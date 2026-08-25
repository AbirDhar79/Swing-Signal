from app.config import settings
from app.llm.base import OCRProvider, Tier2ExtractionProvider
from app.llm.mock_provider import MockOCRProvider, MockTier2ExtractionProvider

_tier2_provider: Tier2ExtractionProvider | None = None
_ocr_provider: OCRProvider | None = None


def get_tier2_provider() -> Tier2ExtractionProvider:
    """Provider selection point. Add elif branches here (e.g. "deepseek",
    "qwen") backed by a real class implementing Tier2ExtractionProvider once
    settings.tier2_api_key is populated - nothing else in the app changes.
    """
    global _tier2_provider
    if _tier2_provider is None:
        if settings.tier2_extraction_provider == "mock":
            _tier2_provider = MockTier2ExtractionProvider()
        else:
            raise NotImplementedError(
                f"Tier-2 provider '{settings.tier2_extraction_provider}' is not wired yet - "
                "implement it in app/llm/ and register it in factory.py"
            )
    return _tier2_provider


def get_ocr_provider() -> OCRProvider:
    global _ocr_provider
    if _ocr_provider is None:
        if settings.ocr_provider == "mock":
            _ocr_provider = MockOCRProvider()
        else:
            raise NotImplementedError(
                f"OCR provider '{settings.ocr_provider}' is not wired yet - "
                "implement it in app/llm/ and register it in factory.py"
            )
    return _ocr_provider
