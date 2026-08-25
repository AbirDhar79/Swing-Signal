from typing import Optional

from fastapi import APIRouter
from pydantic import BaseModel

from app.llm.factory import get_tier2_provider
from app.llm.schemas import ExtractedEvent

router = APIRouter(prefix="/extraction", tags=["extraction"])


class ExtractionTestRequest(BaseModel):
    raw_text: str
    ticker: Optional[str] = None
    category: Optional[str] = None


@router.post("/test", response_model=ExtractedEvent)
async def test_extraction(payload: ExtractionTestRequest) -> ExtractedEvent:
    """Manually run the Tier-2 extraction provider against arbitrary text -
    useful for verifying the routine-disclosure filter and JSON schema
    without waiting for the scheduler."""
    return await get_tier2_provider().extract(payload.raw_text, payload.ticker, payload.category)
