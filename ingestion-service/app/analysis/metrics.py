import math
from typing import Optional

from app.analysis.base import StockAnalysis


def _safe(value: object) -> Optional[float]:
    try:
        if value is None:
            return None
        number = float(value)
        if math.isnan(number) or math.isinf(number):
            return None
        return round(number, 4)
    except (TypeError, ValueError):
        return None


def _rsi(closes: list[float], period: int = 14) -> Optional[float]:
    if len(closes) < period + 1:
        return None
    gains = 0.0
    losses = 0.0
    for i in range(-period, 0):
        delta = closes[i] - closes[i - 1]
        if delta >= 0:
            gains += delta
        else:
            losses -= delta
    avg_gain = gains / period
    avg_loss = losses / period
    if avg_loss == 0:
        return 100.0
    rs = avg_gain / avg_loss
    return round(100 - (100 / (1 + rs)), 2)


def evaluate_gates(
    trailing_pe: Optional[float],
    rsi_14: Optional[float],
    price_vs_sma20_pct: Optional[float],
    max_pe: float = 80,
    max_rsi: float = 85,
) -> tuple[bool, bool]:
    fundamentals_passed = trailing_pe is None or trailing_pe <= max_pe
    technicals_passed = True
    if rsi_14 is not None and rsi_14 > max_rsi:
        technicals_passed = False
    if price_vs_sma20_pct is not None and price_vs_sma20_pct < -8:
        technicals_passed = False
    return fundamentals_passed, technicals_passed


def build_summary(analysis: StockAnalysis) -> str:
    parts = [f"[{analysis.provider}]"]
    if analysis.last_price is not None:
        parts.append(f"Last ₹{analysis.last_price}")
    if analysis.trailing_pe is not None:
        parts.append(f"P/E {analysis.trailing_pe}")
    if analysis.rsi_14 is not None:
        parts.append(f"RSI {analysis.rsi_14}")
    if analysis.volume_spike_ratio is not None:
        parts.append(f"Vol {analysis.volume_spike_ratio}x")
    if analysis.price_vs_sma20_pct is not None:
        parts.append(f"vs SMA20 {analysis.price_vs_sma20_pct}%")
    fa = "FA pass" if analysis.fundamentals_passed else "FA fail"
    ta = "TA pass" if analysis.technicals_passed else "TA fail"
    parts.append(f"{fa} / {ta}")
    return " | ".join(parts)


__all__ = ["StockAnalysis", "_safe", "_rsi", "evaluate_gates", "build_summary"]
