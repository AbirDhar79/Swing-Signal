# Swing Signal Desk - NSE/BSE Event-Driven Trading Signal Platform

An end-to-end scaffold for a 2-10 day event-driven swing trading pipeline: ingests
BSE/NSE Reg 30 disclosures and news, extracts structured catalysts with an LLM,
scores them with a reasoning LLM, validates them against market data (Zerodha
Kite Connect), applies capital-safeguard rules, and surfaces everything on a
live React dashboard.

Every paid external integration (Tier-1/Tier-2 LLMs, Zerodha, Telegram) is
implemented behind a provider interface with a **mock implementation**, so the
whole pipeline runs today with zero API keys.

**Handoff for another person:** [HANDOFF_GUIDE.md](./HANDOFF_GUIDE.md) (architecture, every screen, Redis, how a buy suggestion is produced, mocked vs free, how to run).

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the compact diagram and how to swap a mock for a real provider later.

## Stack

- `ingestion-service/` - Python + FastAPI: real Google News RSS polling, mock
  BSE/NSE disclosure feed, PyMuPDF PDF parsing, mock OCR + Tier-2 extraction.
- `backend/` - Node.js + Express + TypeScript: orchestration API, WebSocket
  push, mock Tier-1 reasoning, mock Zerodha client, capital-safeguard rules,
  mock Telegram notifier.
- `frontend/` - React + TypeScript + Vite: Dashboard, Signal Detail,
  Disclosures, Alerts Log, Settings, with live updates over WebSocket.
- `db/migrations/` - Shared Postgres schema, applied by the backend's
  migration runner.

## Running everything with Docker (recommended)

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```bash
docker compose up --build
```

This starts Postgres, Redis, the backend (after running migrations
automatically), and the ingestion service. Then run the frontend separately:

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173.

## Running everything locally without Docker

You'll need a local Postgres 14+ and Redis instance.

1. **Database**

   ```bash
   createdb stockmarket
   ```

2. **Backend**

   ```bash
   cd backend
   npm install
   cp .env.example .env   # edit DATABASE_URL / REDIS_URL if needed
   npm run migrate         # applies db/migrations/*.sql
   npm run dev             # http://localhost:4000, WebSocket at /ws
   ```

3. **Ingestion service**

   ```bash
   cd ingestion-service
   python -m venv .venv
   .venv\Scripts\activate      # Windows; use `source .venv/bin/activate` on macOS/Linux
   pip install -r requirements.txt
   copy .env.example .env      # cp on macOS/Linux
   uvicorn app.main:app --reload --port 8000
   ```

4. **Frontend**

   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev                 # http://localhost:5173
   ```

## Seeing signals flow through the pipeline

- The ingestion service polls the real, keyless Google News RSS feed every
  `NEWS_POLL_INTERVAL_MINUTES` (default 3) and generates a mock BSE/NSE
  disclosure every `BSE_NSE_POLL_INTERVAL_MINUTES` (default 2).
- To trigger a poll immediately instead of waiting, call:

  ```bash
  curl -X POST http://localhost:8000/ingestion/trigger/bse-nse
  curl -X POST http://localhost:8000/ingestion/trigger/news
  ```

- Actionable events flow: ingestion service -> Redis `actionable_events`
  channel -> backend Tier-1 reasoning + Zerodha validation + capital
  safeguard rules -> `signals` table -> WebSocket broadcast -> dashboard.
- Roughly 20% of mock BSE/NSE disclosures are actionable (the rest are
  routine, matching the real-world ~80% routine ratio) and about 40% of
  those clear the mock Zerodha volume-spike threshold, so give it a few
  cycles to see validated/alerted signals appear.

## Useful endpoints

- Backend health: `GET http://localhost:4000/api/health`
- Ingestion service health: `GET http://localhost:8000/health`
- Test the extraction provider directly:

  ```bash
  curl -X POST http://localhost:8000/extraction/test \
    -H "Content-Type: application/json" \
    -d "{\"raw_text\": \"Company X wins a Rs. 800 Cr order from NHAI\", \"ticker\": \"RAILINFRA\"}"
  ```

## Repository layout

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full diagram and schema.
