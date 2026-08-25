from fastapi import APIRouter

from app.config import settings

router = APIRouter()


@router.get("/health")
async def health() -> dict:
    return {
        "status": "ok",
        "tier2_extraction_provider": settings.tier2_extraction_provider,
        "ocr_provider": settings.ocr_provider,
        "market_data_provider": settings.market_data_provider,
    }
