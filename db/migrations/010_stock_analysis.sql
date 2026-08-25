-- Yahoo Finance symbol used by the free market-data provider (yfinance).
-- Paid Zerodha Kite remains a separate slot; this does not replace it.
ALTER TABLE companies
    ADD COLUMN IF NOT EXISTS yahoo_symbol VARCHAR(32);

UPDATE companies SET yahoo_symbol = 'RVNL.NS' WHERE ticker = 'RAILINFRA' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'BEL.NS' WHERE ticker = 'DEFENCETEC' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'SUNPHARMA.NS' WHERE ticker = 'PHARMALIFE' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'NTPC.NS' WHERE ticker = 'GREENPOWER' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'MOTHERSON.NS' WHERE ticker = 'AUTOCOMP' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'HDFCBANK.NS' WHERE ticker = 'FINSERVE' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'JPPOWER.NS' WHERE ticker = 'SMALLCAP1' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'NBCC.NS' WHERE ticker = 'MIDCONSTR' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'TCS.NS' WHERE ticker = 'ITSERVE' AND yahoo_symbol IS NULL;
UPDATE companies SET yahoo_symbol = 'PIDILITIND.NS' WHERE ticker = 'CHEMWORKS' AND yahoo_symbol IS NULL;

-- Free FA/TA snapshot taken when an actionable event is scored.
CREATE TABLE IF NOT EXISTS stock_analysis (
    id                   SERIAL PRIMARY KEY,
    ticker               VARCHAR(32) NOT NULL,
    yahoo_symbol         VARCHAR(32),
    provider             VARCHAR(64) NOT NULL DEFAULT 'yfinance',
    last_price           NUMERIC(16, 4),
    market_cap_cr        NUMERIC(16, 2),
    trailing_pe          NUMERIC(12, 2),
    debt_to_equity       NUMERIC(12, 2),
    profit_margins       NUMERIC(8, 4),
    return_on_equity     NUMERIC(8, 4),
    rsi_14               NUMERIC(8, 2),
    sma_20               NUMERIC(16, 4),
    price_vs_sma20_pct   NUMERIC(8, 2),
    volume_spike_ratio   NUMERIC(8, 2),
    five_day_return_pct  NUMERIC(8, 2),
    fundamentals_passed  BOOLEAN NOT NULL DEFAULT TRUE,
    technicals_passed    BOOLEAN NOT NULL DEFAULT TRUE,
    summary              TEXT,
    raw_json             JSONB NOT NULL,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_analysis_ticker ON stock_analysis (ticker);
CREATE INDEX IF NOT EXISTS idx_stock_analysis_created_at ON stock_analysis (created_at DESC);

ALTER TABLE signals
    ADD COLUMN IF NOT EXISTS stock_analysis_id INTEGER REFERENCES stock_analysis (id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS analysis_passed BOOLEAN NOT NULL DEFAULT TRUE;

INSERT INTO settings (key, value) VALUES
    ('market_data_provider', '"yfinance"'),
    ('max_trailing_pe', '80'),
    ('max_rsi', '85')
ON CONFLICT (key) DO NOTHING;
