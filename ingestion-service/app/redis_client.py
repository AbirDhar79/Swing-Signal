import json
import logging
from typing import Any, Optional

import redis.asyncio as redis

from app.config import settings

logger = logging.getLogger("ingestion.redis")

ACTIONABLE_EVENTS_CHANNEL = "actionable_events"

_client: Optional[redis.Redis] = None


def get_client() -> redis.Redis:
    global _client
    if _client is None:
        _client = redis.from_url(settings.redis_url, decode_responses=True)
    return _client


async def publish_actionable_event(payload: dict[str, Any]) -> None:
    client = get_client()
    await client.publish(ACTIONABLE_EVENTS_CHANNEL, json.dumps(payload))
    logger.info("Published actionable event for ticker=%s", payload.get("ticker"))


async def close() -> None:
    global _client
    if _client is not None:
        await _client.close()
        _client = None
