import json
import logging
from typing import Any, Optional

import asyncpg

from app.config import settings

logger = logging.getLogger("ingestion.db")

_pool: Optional[asyncpg.Pool] = None


async def connect() -> asyncpg.Pool:
    global _pool
    if _pool is None:
        _pool = await asyncpg.create_pool(dsn=settings.postgres_dsn, min_size=1, max_size=5)
        logger.info("Postgres pool created")
    return _pool


async def disconnect() -> None:
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None
        logger.info("Postgres pool closed")


def pool() -> asyncpg.Pool:
    if _pool is None:
        raise RuntimeError("Postgres pool not initialized - call connect() first")
    return _pool


async def fetch_companies() -> list[dict[str, Any]]:
    rows = await pool().fetch(
        "SELECT ticker, name, market_cap_cr, avg_daily_liquidity_cr, yahoo_symbol FROM companies"
    )
    return [dict(r) for r in rows]


async def fetch_yahoo_symbol(ticker: str) -> str | None:
    row = await pool().fetchrow("SELECT yahoo_symbol FROM companies WHERE ticker = $1", ticker)
    return row["yahoo_symbol"] if row else None


async def insert_disclosure(
    source: str,
    title: str,
    raw_text: str | None,
    ticker: str | None = None,
    pdf_url: str | None = None,
    category: str | None = None,
    is_scanned_pdf: bool = False,
) -> int:
    row = await pool().fetchrow(
        """
        INSERT INTO disclosures (source, ticker, title, raw_text, pdf_url, category, is_scanned_pdf)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING id
        """,
        source,
        ticker,
        title,
        raw_text,
        pdf_url,
        category,
        is_scanned_pdf,
    )
    return row["id"]


async def insert_extracted_event(
    disclosure_id: int,
    ticker: str,
    event_type: str,
    order_value_cr: float | None,
    management_guidance: str | None,
    actionable_catalyst: bool,
    raw_json: dict[str, Any],
    extraction_provider: str,
) -> int:
    row = await pool().fetchrow(
        """
        INSERT INTO extracted_events
            (disclosure_id, ticker, event_type, order_value_cr, management_guidance,
             actionable_catalyst, raw_json, extraction_provider)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id
        """,
        disclosure_id,
        ticker,
        event_type,
        order_value_cr,
        management_guidance,
        actionable_catalyst,
        json.dumps(raw_json),
        extraction_provider,
    )
    return row["id"]


async def insert_stock_analysis(analysis: dict[str, Any]) -> int:
    row = await pool().fetchrow(
        """
        INSERT INTO stock_analysis
            (ticker, yahoo_symbol, provider, last_price, market_cap_cr, trailing_pe,
             debt_to_equity, profit_margins, return_on_equity, rsi_14, sma_20,
             price_vs_sma20_pct, volume_spike_ratio, five_day_return_pct,
             fundamentals_passed, technicals_passed, summary, raw_json)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING id
        """,
        analysis["ticker"],
        analysis.get("yahoo_symbol"),
        analysis["provider"],
        analysis.get("last_price"),
        analysis.get("market_cap_cr"),
        analysis.get("trailing_pe"),
        analysis.get("debt_to_equity"),
        analysis.get("profit_margins"),
        analysis.get("return_on_equity"),
        analysis.get("rsi_14"),
        analysis.get("sma_20"),
        analysis.get("price_vs_sma20_pct"),
        analysis.get("volume_spike_ratio"),
        analysis.get("five_day_return_pct"),
        analysis.get("fundamentals_passed", True),
        analysis.get("technicals_passed", True),
        analysis.get("summary"),
        json.dumps(analysis.get("raw") or {}),
    )
    return row["id"]


async def recent_disclosures(limit: int = 50) -> list[dict[str, Any]]:
    rows = await pool().fetch(
        "SELECT * FROM disclosures ORDER BY received_at DESC LIMIT $1", limit
    )
    return [dict(r) for r in rows]
