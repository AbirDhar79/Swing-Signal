import logging

from apscheduler.schedulers.asyncio import AsyncIOScheduler

from app.config import settings
from app.jobs.pipeline import poll_bse_nse, poll_news

logger = logging.getLogger("ingestion.scheduler")

scheduler = AsyncIOScheduler()


def start() -> None:
    scheduler.add_job(
        lambda: poll_news(settings.news_keyword_list),
        "interval",
        minutes=settings.news_poll_interval_minutes,
        id="poll_news",
        replace_existing=True,
    )
    scheduler.add_job(
        poll_bse_nse,
        "interval",
        minutes=settings.bse_nse_poll_interval_minutes,
        id="poll_bse_nse",
        replace_existing=True,
    )
    scheduler.start()
    logger.info(
        "Scheduler started: news every %sm, BSE/NSE mock feed every %sm",
        settings.news_poll_interval_minutes,
        settings.bse_nse_poll_interval_minutes,
    )


def stop() -> None:
    if scheduler.running:
        scheduler.shutdown(wait=False)
