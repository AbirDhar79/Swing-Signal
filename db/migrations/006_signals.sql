-- Final combined signal: joins a catalyst score with a market validation and the
-- capital-safeguard rules outcome. This is what the dashboard/WebSocket serves.
CREATE TABLE IF NOT EXISTS signals (
    id                        SERIAL PRIMARY KEY,
    ticker                    VARCHAR(32) NOT NULL,
    extracted_event_id        INTEGER REFERENCES extracted_events (id) ON DELETE SET NULL,
    catalyst_score_id         INTEGER REFERENCES catalyst_scores (id) ON DELETE SET NULL,
    market_validation_id      INTEGER REFERENCES market_validation (id) ON DELETE SET NULL,
    catalyst_score            NUMERIC(5, 2),
    market_validated          BOOLEAN NOT NULL DEFAULT FALSE,
    capital_safeguard_passed  BOOLEAN NOT NULL DEFAULT FALSE,
    status                    VARCHAR(32) NOT NULL DEFAULT 'pending', -- pending|validated|rejected|alerted
    rejection_reason          TEXT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_signals_ticker ON signals (ticker);
CREATE INDEX IF NOT EXISTS idx_signals_status ON signals (status);
CREATE INDEX IF NOT EXISTS idx_signals_created_at ON signals (created_at DESC);
