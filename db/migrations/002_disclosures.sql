-- Raw ingested items: BSE/NSE Reg 30 disclosures and Google News RSS items,
-- before any LLM extraction has run against them.
CREATE TABLE IF NOT EXISTS disclosures (
    id             SERIAL PRIMARY KEY,
    source         VARCHAR(64) NOT NULL,          -- 'bse_nse_feed' | 'google_news_rss'
    ticker         VARCHAR(32),                    -- best-effort match at ingestion time
    title          TEXT NOT NULL,
    raw_text       TEXT,
    pdf_url        TEXT,
    category       VARCHAR(64),                    -- e.g. 'order_win', 'investor_meet', 'regulatory', 'other'
    is_scanned_pdf BOOLEAN NOT NULL DEFAULT FALSE,
    received_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_disclosures_ticker ON disclosures (ticker);
CREATE INDEX IF NOT EXISTS idx_disclosures_received_at ON disclosures (received_at DESC);
CREATE INDEX IF NOT EXISTS idx_disclosures_source ON disclosures (source);
