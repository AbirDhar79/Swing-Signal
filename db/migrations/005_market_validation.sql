-- Zerodha Kite Connect technical validation results (volume spikes, price action,
-- circuit-limit status) for a ticker at the time a signal was evaluated.
CREATE TABLE IF NOT EXISTS market_validation (
    id                     SERIAL PRIMARY KEY,
    ticker                 VARCHAR(32) NOT NULL,
    avg_20day_volume       BIGINT,
    current_volume         BIGINT,
    volume_spike_ratio     NUMERIC(6, 2),
    price_action_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    at_circuit_limit       BOOLEAN NOT NULL DEFAULT FALSE,
    provider               VARCHAR(64) NOT NULL DEFAULT 'mock', -- 'mock' | 'zerodha_kite'
    checked_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_market_validation_ticker ON market_validation (ticker);
CREATE INDEX IF NOT EXISTS idx_market_validation_checked_at ON market_validation (checked_at DESC);
