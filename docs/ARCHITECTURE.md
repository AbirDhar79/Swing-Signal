# Architecture

Full handoff (every feature, screen, Redis, how suggestions work): [HANDOFF_GUIDE.md](./HANDOFF_GUIDE.md). Setup: [README.md](./README.md).

## Overview

```mermaid
flowchart TB
    subgraph ingestion [Python Ingestion Service - FastAPI]
        rss[Real Google News RSS Poller]
        bse[Mock BSE/NSE Reg 30 Feed]
        pdf[PyMuPDF Text Extraction]
        ocr[Mock OCR Provider - Qwen-VL/LlamaParse interface]
        tier2[Mock Tier-2 Extraction LLM - DeepSeek/Qwen interface]
        yf[Free yfinance FA/TA]
    end

    subgraph store [Postgres + Redis]
        pg[(Postgres: disclosures, extracted_events, signals, alerts_log)]
        redis[(Redis: job queue / pub-sub)]
    end

    subgraph backend [Node.js/Express Backend]
        api[REST API]
        ws[WebSocket Server]
        tier1[Mock Tier-1 Reasoning LLM - Claude/GPT interface]
        zerodha[Mock Zerodha Kite Client]
        rules[Capital Safeguard Rules Engine]
        telegram[Mock Telegram Notifier]
    end

    subgraph frontend [React Dashboard]
        dash[Dashboard / Signal Feed]
        detail[Signal Detail]
        disc[Disclosures Feed]
        alerts[Alerts Log]
        settings[Settings / Thresholds]
    end

    rss --> pdf
    bse --> pdf
    pdf --> ocr
    ocr --> tier2
    tier2 -->|"actionable_catalyst=True"| yf
    yf --> pg
    yf --> redis
    redis --> api
    api --> tier1
    api --> zerodha
    tier1 --> rules
    zerodha --> rules
    rules --> pg
    rules --> telegram
    api --> pg
    api --> ws
    ws --> dash
    api --> dash
    api --> detail
    api --> disc
    api --> alerts
    api --> settings
```

## Pipeline flow

1. **Ingestion** (`ingestion-service/app/jobs/scheduler.py`) polls Google
   News RSS (real) and generates a mock BSE/NSE disclosure on independent
   intervals.
2. **PDF/OCR normalization** (`app/processing/pdf_parser.py`) extracts text
   with PyMuPDF; near-empty extraction routes to the OCR provider
   (`app/llm/mock_provider.py::MockOCRProvider`).
3. **Tier-2 extraction** (`app/llm/mock_provider.py::MockTier2ExtractionProvider`)
   returns a Pydantic-validated `ExtractedEvent` and applies the
   routine-disclosure filter (`ROUTINE_CATEGORIES` / `ROUTINE_KEYWORDS`) -
   this filter is real rule-based logic, not mocked.
4. Actionable events get a **free Yahoo Finance FA/TA snapshot** (`app/analysis/`) then
   are persisted and published to the Redis `actionable_events` channel.
   Redis is only the live mailbox from Python to Node - not a market-data API.
   Postgres is the long-term store.
5. The Node backend (`backend/src/redis/subscriber.ts`) consumes the message
   and runs `services/signals/signalPipeline.ts`:
   - Tier-1 reasoning (`services/llm/MockTierOneReasoner.ts`) computes a
     0-100 catalyst score plus a fundamentals/materiality check.
   - Zerodha validation (`services/zerodha/MockZerodhaClient.ts`) computes a
     20-day volume spike ratio, price-action confirmation, and circuit-limit
     status.
   - The capital-safeguard rules engine (`services/rules/capitalSafeguard.ts`)
     blocks any signal where the company is below the market-cap/liquidity
     floor or the stock is circuit-limited.
   - The combined result is written to `signals`, broadcast over WebSocket
     to the dashboard, and - if validated - sent through the mock Telegram
     notifier and logged to `alerts_log`.

## Database schema (`db/migrations/`)

| Table | Purpose |
|---|---|
| `companies` | Ticker reference data (market cap, liquidity) used by the safeguard rules |
| `disclosures` | Raw ingested filings/news, pre-extraction |
| `extracted_events` | Tier-2 structured output (event type, order value, actionable flag) |
| `catalyst_scores` | Tier-1 reasoning output (score, reasoning text, checks) |
| `market_validation` | Zerodha volume/price/circuit-limit checks |
| `signals` | Final combined record the dashboard reads |
| `alerts_log` | Audit trail of every alert sent |
| `settings` | User-configurable thresholds and provider selection |

Migrations are plain numbered `.sql` files, applied in order by
`backend/src/db/migrate.ts` (tracked in a `schema_migrations` table), and
shared by both the Python and Node services so they agree on one schema.

## Provider-interface pattern (swapping a mock for a real integration)

Every external dependency is accessed through an interface, with a factory
function that switches on an environment variable. To go from mock to real:

### Tier-2 extraction LLM (DeepSeek / Qwen) - `ingestion-service`

1. Implement a new class in `app/llm/` satisfying `Tier2ExtractionProvider`
   (`app/llm/base.py`), calling the real API and mapping its response into
   an `ExtractedEvent` (`app/llm/schemas.py`).
2. Register it in `app/llm/factory.py::get_tier2_provider`.
3. Set `TIER2_EXTRACTION_PROVIDER=deepseek` (or `qwen`) and `TIER2_API_KEY`
   in `ingestion-service/.env`.

### OCR engine (Qwen-VL / LlamaParse) - `ingestion-service`

Same pattern via `OCRProvider` in `app/llm/base.py` and
`app/llm/factory.py::get_ocr_provider`; set `OCR_PROVIDER` and `OCR_API_KEY`.

### Tier-1 reasoning LLM (Claude / Gemini) - `backend`

1. Implement a class satisfying `TierOneReasoner`
   (`backend/src/services/llm/TierOneReasoner.interface.ts`).
2. Register it in `backend/src/services/llm/factory.ts`.
3. Set `TIER1_REASONING_PROVIDER=claude` (or `gemini`) and the corresponding
   API key in `backend/.env`.

### Zerodha Kite Connect - `backend`

1. Implement a class satisfying `ZerodhaClient`
   (`backend/src/services/zerodha/ZerodhaClient.interface.ts`), typically
   using the `kiteconnect` npm package and the `KITE_*` env vars.
2. Register it in `backend/src/services/zerodha/factory.ts`.
3. Set `ZERODHA_PROVIDER=zerodha_kite`.

### Telegram alerts - `backend`

1. Implement a class satisfying `TelegramNotifier`
   (`backend/src/services/telegram/TelegramNotifier.interface.ts`) that
   POSTs to `https://api.telegram.org/bot<token>/sendMessage`.
2. Register it in `backend/src/services/telegram/factory.ts`.
3. Set `TELEGRAM_PROVIDER=telegram`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.

No route, page, or database schema changes are required for any of the
above - only the factory registration and an env var flip.

## Capital safeguard rules

Implemented in `backend/src/services/rules/capitalSafeguard.ts`, driven by
the `settings` table (editable from the Settings page):

- Blocks any signal where the company's market cap is below
  `min_market_cap_cr` (default ₹500 Cr).
- Blocks any signal where average daily liquidity is below
  `min_daily_liquidity_cr` (default ₹1 Cr).
- Blocks any signal where the stock is currently pinned at a circuit limit.
- The Tier-2 extraction routine-disclosure filter independently keeps
  investor meets, secretarial compliance, voting results, etc. out of the
  actionable pipeline entirely (~80% of real BSE/NSE disclosures are this
  kind of noise).
