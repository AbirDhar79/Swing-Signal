-- Tier-2 extraction LLM output: structured JSON pulled from a disclosure,
-- validated against a Pydantic schema in the ingestion service.
CREATE TABLE IF NOT EXISTS extracted_events (
    id                   SERIAL PRIMARY KEY,
    disclosure_id        INTEGER NOT NULL REFERENCES disclosures (id) ON DELETE CASCADE,
    ticker               VARCHAR(32) NOT NULL,
    event_type           VARCHAR(64) NOT NULL,      -- e.g. 'order_win', 'fda_approval', 'guidance_update'
    order_value_cr       NUMERIC(16, 2),
    management_guidance  TEXT,
    actionable_catalyst  BOOLEAN NOT NULL DEFAULT FALSE,
    raw_json             JSONB NOT NULL,
    extraction_provider  VARCHAR(64) NOT NULL DEFAULT 'mock', -- 'mock' | 'deepseek' | 'qwen'
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_extracted_events_ticker ON extracted_events (ticker);
CREATE INDEX IF NOT EXISTS idx_extracted_events_actionable ON extracted_events (actionable_catalyst);
CREATE INDEX IF NOT EXISTS idx_extracted_events_disclosure_id ON extracted_events (disclosure_id);
