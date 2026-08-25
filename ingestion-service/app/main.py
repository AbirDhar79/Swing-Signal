import logging
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import db, redis_client
from app.jobs import scheduler
from app.routers import extraction, health, ingestion

# Disclosure/news text routinely contains "₹" and other non-ASCII characters;
# Windows consoles default to cp1252 and would otherwise crash on log lines.
for stream in (sys.stdout, sys.stderr):
    if hasattr(stream, "reconfigure"):
        stream.reconfigure(encoding="utf-8", errors="replace")

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("ingestion.main")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await db.connect()
    scheduler.start()
    logger.info("Ingestion service ready")
    yield
    scheduler.stop()
    await redis_client.close()
    await db.disconnect()


app = FastAPI(title="Stock Signal Ingestion Service", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(ingestion.router)
app.include_router(extraction.router)
