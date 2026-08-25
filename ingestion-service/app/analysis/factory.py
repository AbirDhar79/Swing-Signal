import logging
import time
from typing import Optional

from app.analysis.base import MarketDataProvider, StockAnalysis
from app.analysis.fallback_provider import FallbackMarketDataProvider
from app.config import settings

logger = logging.getLogger("ingestion.analysis")

_cache: dict[str, tuple[float, StockAnalysis]] = {}
_CACHE_TTL_SECONDS = 15 * 60


def get_market_data_provider() -> MarketDataProvider:
    if settings.market_data_provider in ("yfinance", "free"):
        from app.analysis.yfinance_provider import YFinanceMarketDataProvider

        return YFinanceMarketDataProvider()
    if settings.market_data_provider == "mock":
        return FallbackMarketDataProvider("MARKET_DATA_PROVIDER=mock")
    raise NotImplementedError(
        f"Market data provider '{settings.market_data_provider}' is not wired yet"
    )


async def analyze_ticker(ticker: str, yahoo_symbol: Optional[str]) -> StockAnalysis:
    cache_key = yahoo_symbol or ticker
    cached = _cache.get(cache_key)
    if cached and (time.time() - cached[0]) < _CACHE_TTL_SECONDS:
        return cached[1]

    provider = get_market_data_provider()
    try:
        analysis = await provider.analyze(ticker, yahoo_symbol)
    except Exception as exc:
        logger.warning("yfinance failed for %s (%s): %s", ticker, yahoo_symbol, exc)
        analysis = await FallbackMarketDataProvider(str(exc)).analyze(ticker, yahoo_symbol)

    _cache[cache_key] = (time.time(), analysis)
    return analysis
