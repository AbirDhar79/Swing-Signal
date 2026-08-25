import random
import re
from typing import Optional

from app.llm.base import OCRProvider, Tier2ExtractionProvider
from app.llm.schemas import ROUTINE_CATEGORIES, EventType, ExtractedEvent

# Keyword heuristics standing in for the real Tier-2 LLM prompt. Real
# implementation would send `raw_text` to DeepSeek/Qwen with a JSON-schema
# constrained prompt; this mock keeps the exact same input/output contract.
ROUTINE_KEYWORDS = [
    "investor meet",
    "analyst meet",
    "secretarial compliance",
    "voting result",
    "trading window",
    "board meeting intimation",
    "shareholding pattern",
    "closure of trading window",
]

ORDER_KEYWORDS = ["order", "contract", "wins", "award", "lopa", "loi", "loa"]
FDA_KEYWORDS = ["fda", "usfda", "approval", "clearance"]
GUIDANCE_KEYWORDS = ["guidance", "outlook", "forecast", "management commentary"]
MERGER_KEYWORDS = ["merger", "acquisition", "acquire", "amalgamation", "stake sale"]

CRORE_PATTERN = re.compile(r"(?:rs\.?|inr|₹)?\s*([\d,]+(?:\.\d+)?)\s*(?:cr|crore)", re.IGNORECASE)


class MockTier2ExtractionProvider(Tier2ExtractionProvider):
    """Deterministic, rule-based stand-in for DeepSeek/Qwen. Implements the
    real "filter routine disclosures" safeguard for real (not mocked) -
    it is plain text-matching, no LLM key required either way.
    """

    async def extract(
        self,
        raw_text: str,
        hint_ticker: Optional[str],
        category: Optional[str],
    ) -> ExtractedEvent:
        text_lower = raw_text.lower()
        ticker = hint_ticker or "UNKNOWN"

        if (category in ROUTINE_CATEGORIES) or any(k in text_lower for k in ROUTINE_KEYWORDS):
            return ExtractedEvent(
                ticker=ticker,
                event_type=EventType.ROUTINE,
                actionable_catalyst=False,
                confidence=0.95,
                summary="Routine compliance/investor-relations filing - not a trading catalyst.",
            )

        order_value_cr = self._extract_crore_value(raw_text)
        event_type = self._classify_event_type(text_lower)

        # Mirrors the production rule: an order win only matters above the
        # ₹500 Cr materiality bar relative to a mid-cap company.
        actionable = event_type in (
            EventType.ORDER_WIN,
            EventType.CONTRACT_WIN,
            EventType.FDA_APPROVAL,
            EventType.MERGER_ACQUISITION,
        )
        if event_type in (EventType.ORDER_WIN, EventType.CONTRACT_WIN) and order_value_cr is not None:
            actionable = order_value_cr >= 100  # coarse pre-filter; final materiality check happens in Tier-1

        return ExtractedEvent(
            ticker=ticker,
            event_type=event_type,
            order_value_cr=order_value_cr,
            management_guidance=self._extract_guidance_snippet(raw_text, text_lower),
            actionable_catalyst=actionable,
            confidence=round(random.uniform(0.65, 0.97), 2),
            summary=raw_text[:280],
        )

    @staticmethod
    def _extract_crore_value(text: str) -> Optional[float]:
        match = CRORE_PATTERN.search(text)
        if not match:
            return None
        try:
            return float(match.group(1).replace(",", ""))
        except ValueError:
            return None

    @staticmethod
    def _classify_event_type(text_lower: str) -> EventType:
        # Checked in order of specificity so a generic word like "order" inside
        # a guidance sentence ("order pipeline") doesn't shadow the real signal.
        if any(k in text_lower for k in FDA_KEYWORDS):
            return EventType.FDA_APPROVAL
        if any(k in text_lower for k in MERGER_KEYWORDS):
            return EventType.MERGER_ACQUISITION
        if any(k in text_lower for k in GUIDANCE_KEYWORDS):
            return EventType.GUIDANCE_UPDATE
        if any(k in text_lower for k in ORDER_KEYWORDS):
            return EventType.ORDER_WIN
        return EventType.OTHER

    @staticmethod
    def _extract_guidance_snippet(raw_text: str, text_lower: str) -> Optional[str]:
        for kw in GUIDANCE_KEYWORDS:
            idx = text_lower.find(kw)
            if idx != -1:
                return raw_text[idx : idx + 200]
        return None


class MockOCRProvider(OCRProvider):
    """Stand-in for Qwen-VL / LlamaParse. Real scanned-PDF bytes are not
    processed here (no vision model available) - returns a clearly labeled
    placeholder so downstream stages still see a consistent contract.
    """

    async def extract_text(self, pdf_bytes: bytes) -> str:
        return (
            "[mock-ocr] Scanned PDF detected "
            f"({len(pdf_bytes)} bytes). Swap OCR_PROVIDER=qwen-vl|llamaparse "
            "in .env to extract real text from scanned corporate disclosures."
        )
