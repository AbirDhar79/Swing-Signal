"""Real, keyless ingestion from Google News RSS. No API key required, so
this stage runs against live data from day one (unlike the LLM/Zerodha/
Telegram stages, which are mocked until real keys are supplied).
"""

import logging
from typing import Any
from urllib.parse import quote_plus

import feedparser
import httpx

logger = logging.getLogger("ingestion.scrapers.news_rss")

GOOGLE_NEWS_RSS_URL = "https://news.google.com/rss/search?q={query}&hl=en-IN&gl=IN&ceid=IN:en"


async def fetch_news_for_keyword(keyword: str, limit: int = 10) -> list[dict[str, Any]]:
    url = GOOGLE_NEWS_RSS_URL.format(query=quote_plus(keyword))
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url, headers={"User-Agent": "Mozilla/5.0"})
            response.raise_for_status()
    except httpx.HTTPError as exc:
        logger.warning("Google News RSS fetch failed for %r: %s", keyword, exc)
        return []

    feed = feedparser.parse(response.content)
    items: list[dict[str, Any]] = []
    for entry in feed.entries[:limit]:
        items.append(
            {
                "title": entry.get("title", "").strip(),
                "link": entry.get("link"),
                "published": entry.get("published"),
                "summary": entry.get("summary", ""),
                "source_keyword": keyword,
            }
        )
    return items


async def fetch_all(keywords: list[str], limit_per_keyword: int = 10) -> list[dict[str, Any]]:
    all_items: list[dict[str, Any]] = []
    for keyword in keywords:
        items = await fetch_news_for_keyword(keyword, limit_per_keyword)
        all_items.extend(items)
    return all_items
