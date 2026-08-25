from fastapi import APIRouter

from app import db
from app.config import settings
from app.jobs.pipeline import poll_bse_nse, poll_news

router = APIRouter(prefix="/ingestion", tags=["ingestion"])


@router.get("/disclosures")
async def list_disclosures(limit: int = 50) -> list[dict]:
    rows = await db.recent_disclosures(limit)
    return rows


@router.post("/trigger/news")
async def trigger_news_poll() -> dict:
    count = await poll_news(settings.news_keyword_list)
    return {"processed": count}


@router.post("/trigger/bse-nse")
async def trigger_bse_nse_poll() -> dict:
    count = await poll_bse_nse()
    return {"processed": count}
