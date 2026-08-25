import asyncio
from typing import Optional

from app.analysis.base import MarketDataProvider, StockAnalysis
from app.analysis.metrics import _rsi, _safe, build_summary, evaluate_gates


class YFinanceMarketDataProvider(MarketDataProvider):
    """Free Yahoo Finance provider. No API key. Delayed quotes, good enough
    for light fundamental + technical checks until Zerodha is paid for.
    """

    async def analyze(self, ticker: str, yahoo_symbol: Optional[str]) -> StockAnalysis:
        symbol = yahoo_symbol or _guess_yahoo_symbol(ticker)
        return await asyncio.to_thread(self._analyze_sync, ticker, symbol)

    def _analyze_sync(self, ticker: str, symbol: str) -> StockAnalysis:
        import yfinance as yf

        stock = yf.Ticker(symbol)
        info = stock.info or {}
        history = stock.history(period="3mo", interval="1d")

        last_price = None
        sma_20 = None
        rsi_14 = None
        volume_spike_ratio = None
        five_day_return_pct = None
        price_vs_sma20_pct = None

        if history is not None and not history.empty:
            closes = [float(x) for x in history["Close"].tolist() if x == x]
            volumes = [float(x) for x in history["Volume"].tolist() if x == x]
            if closes:
                last_price = round(closes[-1], 4)
            if len(closes) >= 20:
                sma_20 = round(sum(closes[-20:]) / 20, 4)
                if last_price and sma_20:
                    price_vs_sma20_pct = round(((last_price - sma_20) / sma_20) * 100, 2)
            rsi_14 = _rsi(closes)
            if len(volumes) >= 21:
                avg_20 = sum(volumes[-21:-1]) / 20
                if avg_20 > 0:
                    volume_spike_ratio = round(volumes[-1] / avg_20, 2)
            if len(closes) >= 6 and closes[-6] != 0:
                five_day_return_pct = round(((closes[-1] - closes[-6]) / closes[-6]) * 100, 2)

        market_cap = _safe(info.get("marketCap"))
        market_cap_cr = round(market_cap / 10_000_000, 2) if market_cap else None
        trailing_pe = _safe(info.get("trailingPE"))
        debt_to_equity = _safe(info.get("debtToEquity"))
        profit_margins = _safe(info.get("profitMargins"))
        return_on_equity = _safe(info.get("returnOnEquity"))

        fundamentals_passed, technicals_passed = evaluate_gates(
            trailing_pe, rsi_14, price_vs_sma20_pct
        )

        analysis = StockAnalysis(
            ticker=ticker,
            yahoo_symbol=symbol,
            provider="yfinance",
            last_price=last_price,
            market_cap_cr=market_cap_cr,
            trailing_pe=trailing_pe,
            debt_to_equity=debt_to_equity,
            profit_margins=profit_margins,
            return_on_equity=return_on_equity,
            rsi_14=rsi_14,
            sma_20=sma_20,
            price_vs_sma20_pct=price_vs_sma20_pct,
            volume_spike_ratio=volume_spike_ratio,
            five_day_return_pct=five_day_return_pct,
            fundamentals_passed=fundamentals_passed,
            technicals_passed=technicals_passed,
            raw={
                "shortName": info.get("shortName"),
                "sector": info.get("sector"),
                "currency": info.get("currency"),
                "fetched_symbol": symbol,
            },
        )
        if last_price is None:
            analysis.summary = (
                f"[yfinance] No price history for {symbol}. "
                "Yahoo may not list this ticker; FA/TA skipped (not failed)."
            )
            analysis.fundamentals_passed = True
            analysis.technicals_passed = True
        else:
            analysis.summary = build_summary(analysis)
        return analysis


def _guess_yahoo_symbol(ticker: str) -> str:
    if ticker.endswith(".NS") or ticker.endswith(".BO"):
        return ticker
    return f"{ticker}.NS"
