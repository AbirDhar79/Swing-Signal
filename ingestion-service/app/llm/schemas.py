from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class EventType(str, Enum):
    ORDER_WIN = "order_win"
    CONTRACT_WIN = "contract_win"
    FDA_APPROVAL = "fda_approval"
    GUIDANCE_UPDATE = "guidance_update"
    MERGER_ACQUISITION = "merger_acquisition"
    ROUTINE = "routine"
    OTHER = "other"


# Filing categories that Reg 30 disclosures are almost always routine noise.
# Per the "safeguard capital" rule: these must never be flagged actionable.
ROUTINE_CATEGORIES = {
    "investor_meet",
    "secretarial_compliance",
    "voting_results",
    "trading_window",
    "board_meeting_intimation",
    "shareholding_pattern",
}


class ExtractedEvent(BaseModel):
    """Strict, Pydantic-validated output of the Tier-2 extraction LLM."""

    ticker: str
    event_type: EventType
    order_value_cr: Optional[float] = None
    management_guidance: Optional[str] = None
    actionable_catalyst: bool = False
    confidence: float = Field(ge=0, le=1, default=0.5)
    summary: Optional[str] = None
