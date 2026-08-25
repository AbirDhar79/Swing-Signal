# Swing Signal Desk — Full System Handoff Guide

This document is meant for someone picking up the project with little prior context. It explains **what the product is**, **how it is built**, **what every screen and service does**, **how a buy suggestion is produced**, and **what is real vs mocked**.

Related shorter files:

- Setup / run commands: [README.md](./README.md)
- Compact technical diagram and provider-swap notes: [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 1. What this product is

**Swing Signal Desk** is an **event-driven swing-trading assistant** for Indian equities (NSE / BSE).

The intended use case is **2–10 day swings**, not long-term investing and not high-frequency day trading.

The core idea:

> Watch **corporate news and disclosures**. If something material happened (big order win, FDA, merger, etc.), score how strong that catalyst looks, check whether the stock is liquid and not circuit-locked, add light fundamental + technical checks, then **suggest considering a buy** on a website (and later Telegram).

It is **not** (today):

- A broker that places live orders
- A full charting terminal (TradingView replacement)
- A complete fundamental research desk (Screener.in / Bloomberg replacement)
- A guaranteed profitable strategy

It **is**:

- A working **end-to-end pipeline** from “raw filing/news” → “structured event” → “scored signal” → “dashboard”
- Designed so **paid APIs can be plugged in later** without rewriting the app

---

## 2. Current status (important for anyone taking this over)

| Area | Status today |
|---|---|
| Website (navigate Dashboard, Detail, Disclosures, Alerts, Settings) | Working |
| Local Postgres + Redis + 3 apps | Working when started |
| Google News RSS | Real, free, no API key |
| BSE/NSE Regulation 30 filings | **Mock generator** (realistic samples, ~80% routine noise) |
| PDF text extraction (PyMuPDF) | Real library, wired |
| OCR for scanned PDFs | Interface exists, **mocked** |
| Tier-2 extraction LLM (DeepSeek / Qwen) | Interface exists, **mocked** (keyword + rules) |
| Tier-1 reasoning LLM (Claude / GPT / Gemini) | Interface exists, **mocked** (heuristic score 0–100) |
| Free fundamentals + technicals | **Yahoo Finance via `yfinance`**, no key |
| Zerodha Kite live ticks / circuits | Interface exists, **mocked** |
| Telegram alerts | Interface exists, **mocked** (logged in Alerts page) |
| Auto live trading | Not implemented (sandbox/order API is a future slot) |
| Firecrawl / paid NewsAPI | Not used (RSS is enough for news headlines) |

**You do not need to paste paid API keys to run or demo this.** All paid providers default to `mock`.

---

## 3. High-level architecture

There are **four moving parts** plus two data stores.

```text
┌──────────────────────────┐     ┌──────────────────────────┐
│  Data sources            │     │  Python ingestion        │
│  - Google News RSS (real)│────▶│  FastAPI :8000           │
│  - Mock BSE/NSE filings  │     │  PDF / OCR / Tier-2 LLM  │
└──────────────────────────┘     │  Free yfinance FA/TA     │
                                 └────────────┬─────────────┘
                                              │
                         save raw + extract   │  if actionable:
                         to Postgres          │  publish JSON
                                              ▼
                                       ┌─────────────┐
                                       │    Redis    │
                                       │  mailbox    │
                                       │  channel:   │
                                       │ actionable_ │
                                       │   events    │
                                       └──────┬──────┘
                                              │ subscribe
                                              ▼
                                 ┌──────────────────────────┐
                                 │  Node backend            │
                                 │  Express :4000           │
                                 │  Tier-1 LLM (mock)       │
                                 │  Zerodha (mock)          │
                                 │  Capital safeguards      │
                                 │  Telegram (mock)         │
                                 │  REST + WebSocket /ws    │
                                 └────────────┬─────────────┘
                                              │
                         save signals         │  HTTP + live WS
                         to Postgres          ▼
                                 ┌──────────────────────────┐
                                 │  React frontend :5173    │
                                 │  Dashboard / Detail /    │
                                 │  Disclosures / Alerts /  │
                                 │  Settings                │
                                 └──────────────────────────┘
```

### Why three languages / apps?

| App | Language | Why it exists |
|---|---|---|
| `ingestion-service/` | Python | Best ecosystem for RSS, PDF (`PyMuPDF`), Yahoo Finance (`yfinance`), future OCR |
| `backend/` | Node.js + TypeScript | API, WebSockets, orchestration, rules, future Kite Connect npm SDK |
| `frontend/` | React + TypeScript + Vite | Website the user actually navigates |

They share **one Postgres database**. They talk live through **Redis pub/sub**.

---

## 4. Redis — what it is and why it exists

This is the piece people usually confuse with a “stock data API”. It is not.

**Redis is a fast in-memory mailbox.**

### Analogy

- **Postgres** = filing cabinet (permanent history of disclosures, scores, signals)
- **Redis** = intercom between two rooms

Python and Node are separate processes. When Python decides “this filing is a real catalyst”, it should not wait for a slow HTTP round-trip that might fail if Node is restarting. It **publishes** a small JSON message on the Redis channel `actionable_events`. Node is **already subscribed**, so it wakes up immediately and continues the pipeline.

### What Redis stores / does in this project

- Channel name: `actionable_events`
- Publisher: Python `ingestion-service/app/redis_client.py`
- Subscriber: Node `backend/src/redis/subscriber.ts`
- Payload example:

```json
{
  "disclosure_id": 12,
  "extracted_event_id": 7,
  "ticker": "CHEMWORKS",
  "event_type": "order_win",
  "actionable_catalyst": true,
  "stock_analysis_id": 1,
  "fundamentals_passed": true,
  "technicals_passed": true,
  "analysis_provider": "yfinance",
  "analysis_summary": "[yfinance] Last ₹... | P/E ... | RSI ... | FA pass / TA pass"
}
```

Redis does **not** hold prices, news, or LLM output long-term. If Redis is down, the backend logs `ECONNREFUSED` and **new signals will not appear**, even if ingestion is still saving disclosures to Postgres.

Local portable Redis (Windows, no Docker) was used at:

`d:\stockmarket\.tools\redis\Redis-8.10.0-Windows-x64-msys2-with-Service\`

Default URL: `redis://localhost:6379/0`

---

## 5. Postgres — the system of record

Database name: `stockmarket`  
Default local URL: `postgresql://postgres:postgres@localhost:5432/stockmarket`

Schema lives in `db/migrations/` as numbered SQL files. The Node command `npm run migrate` applies them in order and records names in `schema_migrations`.

### Tables and what they mean

| Table | What it stores | Who writes it |
|---|---|---|
| `companies` | Reference list: ticker, name, sector, market cap (₹ Cr), avg daily liquidity (₹ Cr), Yahoo symbol | Seed migration; later a real NSE master list |
| `disclosures` | Raw ingested item: source, title, text, category, ticker | Python ingestion |
| `extracted_events` | Structured extraction: event type, order value, guidance, `actionable_catalyst` | Python (Tier-2) |
| `stock_analysis` | Free FA/TA snapshot from Yahoo: P/E, RSI, SMA20, volume, etc. | Python (`yfinance`) |
| `catalyst_scores` | Tier-1 score 0–100 + reasoning text | Node (Tier-1) |
| `market_validation` | Volume spike, price-action flag, circuit-limit flag | Node (Zerodha mock / later real Kite) |
| `signals` | **The thing the dashboard shows** — combined decision + status | Node pipeline |
| `alerts_log` | Every outbound alert (Telegram mock today) | Node |
| `settings` | Thresholds (min market cap, liquidity, volume spike, etc.) | Seed + Settings page |

### Sample companies (seeded)

Internal tickers are fictional labels used by the mock BSE feed. Each is mapped to a **real Yahoo symbol** so free FA/TA can fetch live-ish data:

| Internal ticker | Display name | Yahoo symbol used for FA/TA | Notes |
|---|---|---|---|
| RAILINFRA | Rail Infra Projects Ltd | `RVNL.NS` | Infra / orders |
| DEFENCETEC | Defence Tech Systems Ltd | `BEL.NS` | Defence |
| PHARMALIFE | Pharmalife Formulations Ltd | `SUNPHARMA.NS` | Pharma / FDA-style events |
| GREENPOWER | Green Power Renewables Ltd | `NTPC.NS` | Energy |
| AUTOCOMP | Auto Components India Ltd | `MOTHERSON.NS` | Auto ancillary |
| FINSERVE | Finserve Capital Ltd | `HDFCBANK.NS` | Financials |
| SMALLCAP1 | Tiny Ventures Ltd | `JPPOWER.NS` | Intentionally **below** ₹500 Cr / ₹1 Cr liquidity floor so safeguards can reject |
| MIDCONSTR | Mid Construction Corp Ltd | `NBCC.NS` | Construction |
| ITSERVE | IT Services Global Ltd | `TCS.NS` | IT |
| CHEMWORKS | Chemworks Industries Ltd | `PIDILITIND.NS` | Chemicals |

`SMALLCAP1` exists on purpose: the rules engine must be able to **block** illiquid / tiny names.

---

## 6. End-to-end pipeline (how a “buy suggestion” is born)

This is the most important section for understanding the product.

### Step 1 — Ingestion (every 1–3 minutes, or on manual trigger)

Two sources:

1. **Google News RSS** (real)  
   Keywords such as “NSE order win”, “BSE regulatory disclosure”. No API key.  
   File: `ingestion-service/app/scrapers/news_rss.py`  
   Trigger: `POST http://localhost:8000/ingestion/trigger/news`

2. **Mock BSE/NSE Regulation 30 feed**  
   Official exchange scrapers are anti-bot / out of scope for this pass.  
   Generator emits realistic filings. ~80% are routine (investor meet, voting results, trading window). ~20% are catalysts (order win, FDA, merger, guidance).  
   File: `ingestion-service/app/scrapers/bse_nse_feed.py`  
   Trigger: `POST http://localhost:8000/ingestion/trigger/bse-nse`  
   Auto poll: every `BSE_NSE_POLL_INTERVAL_MINUTES` (default 2)

### Step 2 — Text / PDF normalization

- Digital PDFs: **PyMuPDF** (`fitz`) extracts text, typically in milliseconds.
- If extracted text is nearly empty, it is treated as a **scanned PDF** and sent to the OCR provider.
- OCR today is **mock** (returns a placeholder string). Real options later: Qwen-VL or LlamaParse.

File: `ingestion-service/app/processing/pdf_parser.py`

### Step 3 — Tier-2 structured extraction (cheap/fast LLM slot)

**Purpose:** Turn messy text into strict JSON.

Output schema (`ExtractedEvent`):

- `ticker`
- `event_type` (`order_win`, `contract_win`, `fda_approval`, `guidance_update`, `merger_acquisition`, `routine`, `other`)
- `order_value_cr`
- `management_guidance`
- `actionable_catalyst` (true/false)
- `confidence`, `summary`

**Today:** `MockTier2ExtractionProvider` uses keyword rules, not a paid model. The **routine-disclosure filter is real logic**, not fake:

Routine categories that always get `actionable_catalyst = false`:

- investor meet
- secretarial compliance
- voting results
- trading window
- board meeting intimation
- shareholding pattern

Order wins extract “Rs. X Cr” with a regex. Coarse pre-filter: order value below ₹100 Cr is less likely to be marked actionable.

**Later:** swap to DeepSeek / Qwen by implementing the same interface and setting `TIER2_EXTRACTION_PROVIDER`.

If `actionable_catalyst` is **false**, the item still sits in Disclosures, but **Redis is not notified** and no trading signal is created. That is how 80%+ of filings are thrown away.

### Step 4 — Free fundamental + technical analysis (Yahoo)

Only runs for **actionable** events.

File: `ingestion-service/app/analysis/`

- Provider: `yfinance` (free, delayed ~15 minutes, no key)
- Looks up `companies.yahoo_symbol`
- Computes / fetches:
  - **Fundamentals:** last price, market cap (₹ Cr), trailing P/E, debt/equity, profit margins, ROE
  - **Technicals:** RSI(14), SMA(20), price vs SMA20 %, volume vs 20-day average, 5-day return
- Light gates (fail = analysis_passed false):
  - Trailing P/E **> 80** → FA fail
  - RSI **> 85** → TA fail (overbought chase)
  - Price **more than 8% below SMA20** → TA fail (downtrend)
- Missing data does **not** fail the gate (None is treated as pass)
- 15-minute in-memory cache per Yahoo symbol (avoids hammering Yahoo)
- If Yahoo rate-limits (`Too Many Requests`), a **fallback** snapshot is stored so the pipeline still continues; FA/TA is marked unavailable, not failed

Saved in `stock_analysis`. IDs and pass/fail flags go into the Redis message.

### Step 5 — Node consumes Redis and scores the signal

File: `backend/src/services/signals/signalPipeline.ts`

Runs in parallel:

1. **Tier-1 reasoning LLM (mocked)**  
   Base score by event type (e.g. FDA ~65, order win ~55). Adds points if order value ≥ ₹500 Cr (materiality bar). Writes `catalyst_scores`.

2. **Zerodha client (mocked)**  
   Fake 20-day volume vs current volume. ~40% of the time it simulates a ≥2x spike. ~5% of the time it simulates a circuit lock. Writes `market_validation`.  
   **This is the paid live-data slot.** Real Kite Connect costs about **₹500/month** because live ticks + historical candles are not on the free Personal API.

Then **capital safeguards** (`capitalSafeguard.ts`):

- Reject if at circuit limit
- Reject if company not in `companies`
- Reject if market cap < `min_market_cap_cr` (default ₹500 Cr)
- Reject if avg daily liquidity < `min_daily_liquidity_cr` (default ₹1 Cr)

Then combine:

| Check | Pass condition |
|---|---|
| Capital safeguard | See above |
| Market validated | `price_action_confirmed` AND volume spike ≥ 2x (mock Zerodha) |
| Analysis passed | Yahoo FA pass AND TA pass (or fallback with both true) |

**All three must pass** for status `validated`. Then Telegram mock fires and status becomes `alerted`.

### Step 6 — Dashboard

Node:

- Inserts into `signals`
- Broadcasts WebSocket events `signal.created` / `signal.alerted` on `ws://localhost:4000/ws`
- Frontend Dashboard prepends the new row without refresh

**Alerted / validated on the Dashboard = the system’s current “consider buying this” suggestion.** It does **not** place an order.

---

## 7. Signal statuses (Dashboard badges)

| Status | Meaning |
|---|---|
| `pending` | Reserved; pipeline currently writes a final status immediately |
| `validated` | Passed all gates, about to alert |
| `alerted` | Passed + Telegram mock ran; this is a **buy suggestion** |
| `rejected` | Something failed (safeguard, volume/circuit, or FA/TA gate). `rejection_reason` explains why |

Rejected signals are still useful: they prove the filters work (especially `SMALLCAP1` and routine filings).

---

## 8. Website — each page / “slide” explained

The UI is a dark dashboard with a **left sidebar**. Sidebar footer shows **Live signal stream** (green = WebSocket connected).

Routes are in `frontend/src/App.tsx`.

### 8.1 Dashboard (`/`) — Signal Feed

**What you see:** Table of signals — ticker, event type, catalyst score bar (0–100), status badge, created time. Three summary cards: evaluated / validated+alerted / rejected.

**What it does:** This is the **home screen**. It is the list of suggestions. Click a ticker to open Signal Detail. New signals appear live via WebSocket.

**Empty state:** If nothing is listed, ingestion has not produced an *actionable + fully validated* event yet. Trigger mock filings (see section 12).

### 8.2 Signal Detail (`/signals/:id`)

**What you see (cards):**

1. **Tier-1 Catalyst Reasoning** — score bar, mock reasoning text, materiality JSON, provider name (`mock` until a real LLM is wired)
2. **Free fundamentals (Yahoo Finance)** — Yahoo symbol, last price, market cap, P/E, debt/equity, margins, ROE, FA pass/fail
3. **Free technicals (Yahoo Finance)** — RSI, SMA20, price vs SMA, volume ratio, 5-day return, TA pass/fail, one-line summary
4. **Zerodha Market Validation** — 20-day volume, current volume, spike ratio, price-action confirmed, circuit limit, provider (`mock` until Kite is paid)
5. **Source Disclosure** — original title + raw text
6. **Extracted Event (Tier-2)** — order value ₹ Cr, management guidance
7. **Alerts sent** — Telegram mock messages for this signal

**What it does:** Answers “**why** did the system suggest or reject this?” Older signals created before FA/TA was added may have empty Yahoo cards.

### 8.3 Disclosures (`/disclosures`)

**What you see:** Every ingested item, including junk. Filter by source (`bse_nse_feed` vs `google_news_rss`). Columns: time, source, ticker, title, category, whether it was marked actionable.

**What it does:** Shows the **top of the funnel**. Most rows should *not* become signals. If Disclosures grow but Dashboard stays empty, either everything is routine, or validation/safeguards/Yahoo gates are rejecting actionable ones — open Detail on rejected signals to see why.

### 8.4 Alerts Log (`/alerts`)

**What you see:** Outbound alert history: ticker, message, channel (`telegram`), provider (`mock`), time.

**What it does:** Audit trail of “what would have been pushed to your phone”. Nothing is sent to a real Telegram chat until `TELEGRAM_PROVIDER` is switched and bot token + chat id are set.

### 8.5 Settings (`/settings`)

**What you see:**

- Editable thresholds: min order value, min market cap, min daily liquidity, min volume spike
- Provider pills: Tier-1 LLM, Zerodha, Telegram (paid slots, mocked), Market data = `yfinance` (free, live)
- Short explanation of Redis

**What it does:** Lets you tighten/loosen capital rules without code changes. Provider names are read from env; swapping a mock to real is an env + factory change, not a Settings dropdown (yet).

---

## 9. Feature list (product capabilities)

### Working now

1. Ingest real Google News RSS by keyword  
2. Generate realistic mock SEBI Reg 30-style disclosures  
3. Parse digital PDFs with PyMuPDF  
4. Structured event extraction with JSON schema  
5. Filter routine compliance filings  
6. Free Yahoo fundamental snapshot  
7. Free Yahoo technical snapshot (RSI / SMA / volume / short return)  
8. Light FA/TA gates that can reject a signal  
9. Mock catalyst scoring 0–100  
10. Mock volume-spike and circuit-limit checks  
11. Capital safeguards (market cap, liquidity, circuit)  
12. Persist everything in Postgres  
13. Live dashboard via WebSocket  
14. Alert audit log (mock Telegram)  
15. Manual trigger endpoints for demos  
16. Provider interfaces so paid APIs can be added without rewriting UI/DB  

### Intentionally not built yet

- Real BSE/NSE corporate announcement scraping  
- Real Claude / GPT / DeepSeek / Qwen calls  
- Real Zerodha WebSocket ticks  
- Real Telegram bot messages  
- Real OCR for scanned PDFs  
- Firecrawl (expensive crawler; RSS is enough for headlines)  
- Full chart UI, MACD, support/resistance drawing  
- Deep fundamental model (peer comps, quarterly quality, forensic accounting)  
- Paper/live order placement  
- User login / multi-tenant auth  

---

## 10. Paid vs free providers (what to buy later)

Keep the paid **slots**. Use free where it is good enough.

| Job | Free now | Paid later |
|---|---|---|
| News headlines | Google News RSS | Optional NewsAPI |
| Full article HTML scrape | Not needed | Firecrawl (can get expensive; skip unless you must) |
| Extract JSON from filings | Mock rules | DeepSeek / Qwen (cheap, high volume) |
| Judge catalyst quality | Mock score | Claude / Gemini (better reasoning) |
| FA/TA snapshots | **yfinance** | Not required for research-grade; still delayed |
| Live volume, LTP, exact circuit | Mock Zerodha | **Kite Connect ~₹500/month** (free Personal plan has **no** market data) |
| Phone alerts | Alerts page | Telegram Bot API (cheap) |
| Scanned PDFs | Mock OCR | LlamaParse / Qwen-VL |

**Recommended spend order (when real money / real trading):**

1. Prove the local pipeline (already done)  
2. Keep yfinance for FA/TA  
3. Add a cheap extraction LLM if mock keywords miss too much  
4. Add Telegram  
5. Add Kite Connect only when you need live tape  
6. Add Claude for final reasoning last (most expensive per token)

---

## 11. LLMs — do we need them to suggest buys?

**Yes for this product’s design**, but not for every step.

| Step | Needs LLM? |
|---|---|
| Download news / generate mock filings | No |
| PDF text layer | No |
| “Is this an order win vs investor meet? What is the ₹ Cr?” | **Yes (Tier-2)** — or today’s keyword mock |
| “Is management guidance credible? How strong is the catalyst 0–100?” | **Yes (Tier-1)** — or today’s heuristic mock |
| P/E, RSI, volume vs average | No (Yahoo + math) |
| Don’t trade tiny/illiquid/circuit names | No (rules) |
| Show on website | No |

Mocks exist so the **same screens** work before anyone pastes Anthropic / OpenAI / DeepSeek keys.

---

## 12. How to run locally (handoff checklist)

Need: Node 20+, Python 3.11+, Postgres 16, Redis on `:6379`.

1. Copy env files from `.env.example` (leave API keys blank; providers = `mock`; `MARKET_DATA_PROVIDER=yfinance`)
2. Create DB `stockmarket` if missing  
3. `cd backend && npm install && npm run migrate && npm run dev` → `:4000`
4. `cd ingestion-service && .venv\Scripts\activate && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000`
5. `cd frontend && npm install && npm run dev` → `:5173`
6. Start Redis if needed (portable Windows build under `.tools/redis/...`)
7. Open http://localhost:5173
8. Generate a signal:

```powershell
Invoke-RestMethod -Method POST http://localhost:8000/ingestion/trigger/bse-nse
```

Repeat a few times. Only ~20% of mock filings are catalysts, and not all pass volume/FA/TA gates.

Health checks:

- `GET http://localhost:4000/api/health`
- `GET http://localhost:8000/health`

Manual extraction test:

```text
POST http://localhost:8000/extraction/test
{ "raw_text": "Company X wins a Rs. 800 Cr order from NHAI", "ticker": "RAILINFRA" }
```

---

## 13. Backend REST API (what the website calls)

Base: `http://localhost:4000/api`

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness |
| GET | `/signals` | Signal list for Dashboard |
| GET | `/signals/:id` | Full detail including Yahoo analysis, disclosure, alerts |
| GET | `/disclosures` | Raw intake feed |
| GET | `/alerts` | Telegram mock log |
| GET | `/settings` | Thresholds + provider names |
| PUT | `/settings` | Update thresholds |
| GET | `/companies` | Seeded company reference |

WebSocket: `ws://localhost:4000/ws`  
Messages: `{ type, payload }` e.g. `signal.created`, `signal.alerted`

Ingestion (Python) extras:

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Providers in use |
| GET | `/ingestion/disclosures` | Recent raw items |
| POST | `/ingestion/trigger/bse-nse` | One mock filing now |
| POST | `/ingestion/trigger/news` | Poll Google News now |
| POST | `/extraction/test` | Run Tier-2 on arbitrary text |

---

## 14. Repository map

```text
stockmarket/
  ingestion-service/     Python FastAPI
    app/scrapers/        news_rss.py (real), bse_nse_feed.py (mock)
    app/processing/      pdf_parser.py
    app/llm/             Tier-2 + OCR interfaces + mocks
    app/analysis/        yfinance FA/TA + fallback + cache
    app/jobs/            pipeline.py + scheduler
    app/routers/         health, ingestion, extraction
  backend/               Node Express TypeScript
    src/services/llm/    Tier-1 interface + mock
    src/services/zerodha/  Kite interface + mock
    src/services/telegram/ notifier interface + mock
    src/services/rules/  capitalSafeguard.ts
    src/services/signals/ signalPipeline.ts
    src/redis/           pub/sub client
    src/websocket/       /ws broadcast
    src/routes/          REST
  frontend/              React Vite
    src/pages/           Dashboard, SignalDetail, Disclosures, AlertsLog, Settings
  db/migrations/         shared SQL schema
  docs/                  this guide + README + ARCHITECTURE
  docker-compose.yml     Postgres + Redis + backend + ingestion
```

---

## 15. How to swap a mock for a real paid API later

Pattern: **interface + factory + env var**. Callers (pipeline, routes, UI) do not change.

Example (Tier-1):

1. Implement `TierOneReasoner` in `backend/src/services/llm/`
2. Register in `factory.ts`
3. Set `TIER1_REASONING_PROVIDER=claude` and `ANTHROPIC_API_KEY=...` in `backend/.env`

Same idea for Zerodha (`ZERODHA_PROVIDER`, `KITE_*`), Telegram (`TELEGRAM_*`), Tier-2 (`TIER2_EXTRACTION_PROVIDER`, `TIER2_API_KEY`), OCR (`OCR_PROVIDER`).

Details: [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 16. Known limitations / gotchas

- Mock tickers are **not** real NSE symbols; Yahoo mapping is a demo bridge. For production, store real NSE codes (`RELIANCE`, `TCS`, …) and `.NS` / `.BO` suffixes.
- Yahoo is delayed and can **rate-limit**. Fallback keeps the pipeline alive but FA/TA will look empty.
- Mock Zerodha volume is **random**, so the same catalyst can pass one run and fail the next. That is expected until Kite is live.
- Google News items often have **no ticker**. Extraction may yield `UNKNOWN` and then safeguards reject (no company row).
- News poller uses a lambda in the scheduler; `poll_news` should be awaited properly if news volume looks stuck (known rough edge).
- No authentication on APIs — fine on localhost, not for a public server.
- Not investment advice. Filters reduce some obvious traps; they do not make a signal “correct”.

---

## 17. Suggested next work (for the next owner)

In order of usefulness vs cost:

1. Keep running locally; click every page; trigger mock filings until FA/TA cards populate on a **new** signal  
2. Fix news ticker matching (map RSS titles to NSE symbols)  
3. Improve yfinance resilience (backoff, official NSE symbols only)  
4. Real Telegram bot  
5. Cheap Tier-2 LLM for extraction quality  
6. Real Kite Connect when live tape is required  
7. Real BSE/NSE disclosure poller  
8. Only then: paper trading / order APIs  

---

## 18. One-paragraph summary you can forward

Swing Signal Desk is a local NSE/BSE event-driven swing signal app: Python pulls news and mock corporate filings, extracts whether a catalyst is real, attaches **free Yahoo fundamentals and technicals**, then Node scores it (mocked LLM), checks mocked Zerodha volume/circuits, applies market-cap/liquidity safety rules, and shows **buy suggestions** on a React dashboard with live updates. Redis is only the live mailbox between Python and Node; Postgres stores history. Paid Claude, DeepSeek, Zerodha, and Telegram are **pluggable slots still on mock**. No paid keys are required to demo. It is a research/alert scaffold, not a live broker.
