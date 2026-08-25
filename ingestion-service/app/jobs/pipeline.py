"""Shared ingestion -> extraction -> publish pipeline used by both the news
and BSE/NSE polling jobs (and by the manual-trigger API routes for testing).
"""

import logging
from typing import Any, Optional

from app import db, redis_client
from app.llm.factory import get_tier2_provider
from app.processing.pdf_parser import extract_text_from_pdf

logger = logging.getLogger("ingestion.pipeline")


async def process_raw_item(
    source: str,
    title: str,
    raw_text: Optional[str],
    ticker: Optional[str] = None,
    category: Optional[str] = None,
    pdf_bytes: Optional[bytes] = None,
) -> dict[str, Any]:
    """Runs one item through PDF/OCR normalization (if needed), Tier-2
    extraction, persistence, and - if actionable - publishes it for the
    Node backend's Tier-1/Zerodha/rules stage to pick up.
    """
    is_scanned = False
    if pdf_bytes is not None:
        raw_text, is_scanned = extract_text_from_pdf(pdf_bytes)
        if is_scanned:
            from app.llm.factory import get_ocr_provider

            raw_text = await get_ocr_provider().extract_text(pdf_bytes)

    raw_text = raw_text or title

    disclosure_id = await db.insert_disclosure(
        source=source,
        title=title,
        raw_text=raw_text,
        ticker=ticker,
        category=category,
        is_scanned_pdf=is_scanned,
    )

    extracted = await get_tier2_provider().extract(raw_text, ticker, category)

    extracted_event_id = await db.insert_extracted_event(
        disclosure_id=disclosure_id,
        ticker=extracted.ticker,
        event_type=extracted.event_type.value,
        order_value_cr=extracted.order_value_cr,
        management_guidance=extracted.management_guidance,
        actionable_catalyst=extracted.actionable_catalyst,
        raw_json=extracted.model_dump(mode="json"),
        extraction_provider="mock",
    )

    result = {
        "disclosure_id": disclosure_id,
        "extracted_event_id": extracted_event_id,
        "ticker": extracted.ticker,
        "event_type": extracted.event_type.value,
        "actionable_catalyst": extracted.actionable_catalyst,
    }

    if extracted.actionable_catalyst:
        from app.analysis.factory import analyze_ticker

        yahoo_symbol = await db.fetch_yahoo_symbol(extracted.ticker)
        analysis = await analyze_ticker(extracted.ticker, yahoo_symbol)
        analysis_id = await db.insert_stock_analysis(analysis.model_dump(mode="json"))
        result["stock_analysis_id"] = analysis_id
        result["fundamentals_passed"] = analysis.fundamentals_passed
        result["technicals_passed"] = analysis.technicals_passed
        result["analysis_provider"] = analysis.provider
        result["analysis_summary"] = analysis.summary
        await redis_client.publish_actionable_event(result)

    return result


async def poll_news(keywords: list[str]) -> int:
    from app.scrapers.news_rss import fetch_all

    items = await fetch_all(keywords)
    count = 0
    for item in items:
        await process_raw_item(
            source="google_news_rss",
            title=item["title"],
            raw_text=item.get("summary") or item["title"],
            category=None,
        )
        count += 1
    logger.info("Processed %d news items", count)
    return count


async def poll_bse_nse() -> int:
    from app.scrapers.bse_nse_feed import generate_mock_disclosure

    companies = await db.fetch_companies()
    disclosure = generate_mock_disclosure(companies)
    await process_raw_item(
        source="bse_nse_feed",
        title=disclosure["title"],
        raw_text=disclosure["raw_text"],
        ticker=disclosure["ticker"],
        category=disclosure["category"],
    )
    logger.info("Processed 1 mock BSE/NSE disclosure for %s", disclosure["ticker"])
    return 1
