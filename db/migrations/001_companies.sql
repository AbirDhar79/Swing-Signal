-- Reference table of tradable companies, used by the capital safeguard rules
-- (market cap / liquidity thresholds) before any signal is allowed to auto-trade.
CREATE TABLE IF NOT EXISTS companies (
    id                      SERIAL PRIMARY KEY,
    ticker                  VARCHAR(32) NOT NULL UNIQUE,
    name                    VARCHAR(255) NOT NULL,
    exchange                VARCHAR(16) NOT NULL DEFAULT 'NSE',
    sector                  VARCHAR(128),
    market_cap_cr           NUMERIC(16, 2),
    avg_daily_liquidity_cr  NUMERIC(16, 2),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_companies_ticker ON companies (ticker);
