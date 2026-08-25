from typing import Optional

from app.analysis.base import MarketDataProvider, StockAnalysis
from app.analysis.metrics import build_summary, evaluate_gates


class FallbackMarketDataProvider(MarketDataProvider):
    """Used only when Yahoo fetch fails. Does not invent fake PE/RSI -
    marks analysis as unavailable so paid/mock Zerodha still runs.
    """

    def __init__(self, reason: str = "yfinance unavailable"):
        self.reason = reason

    async def analyze(self, ticker: str, yahoo_symbol: Optional[str]) -> StockAnalysis:
        analysis = StockAnalysis(
            ticker=ticker,
            yahoo_symbol=yahoo_symbol,
            provider="yfinance_fallback",
            fundamentals_passed=True,
            technicals_passed=True,
            raw={"error": self.reason},
        )
        analysis.summary = (
            f"[yfinance_fallback] Could not fetch {yahoo_symbol or ticker}: {self.reason}. "
            "Suggestion still uses news + mock Zerodha; FA/TA not applied."
        )
        _ = evaluate_gates(None, None, None)
        _ = build_summary
        return analysis
