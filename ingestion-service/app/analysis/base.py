from abc import ABC, abstractmethod
from typing import Any, Optional

from pydantic import BaseModel, Field


class StockAnalysis(BaseModel):
    ticker: str
    yahoo_symbol: Optional[str] = None
    provider: str
    last_price: Optional[float] = None
    market_cap_cr: Optional[float] = None
    trailing_pe: Optional[float] = None
    debt_to_equity: Optional[float] = None
    profit_margins: Optional[float] = None
    return_on_equity: Optional[float] = None
    rsi_14: Optional[float] = None
    sma_20: Optional[float] = None
    price_vs_sma20_pct: Optional[float] = None
    volume_spike_ratio: Optional[float] = None
    five_day_return_pct: Optional[float] = None
    fundamentals_passed: bool = True
    technicals_passed: bool = True
    summary: str = ""
    raw: dict[str, Any] = Field(default_factory=dict)


class MarketDataProvider(ABC):
    """Free or paid market-data source used for light FA/TA.

    yfinance is the free default. Zerodha Kite stays a separate paid slot
    for live ticks/circuits and is not replaced by this interface.
    """

    @abstractmethod
    async def analyze(self, ticker: str, yahoo_symbol: Optional[str]) -> StockAnalysis:
        ...
