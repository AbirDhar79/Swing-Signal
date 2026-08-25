-- Simple key/value store for user-configurable thresholds, edited from the
-- frontend Settings page (e.g. min order value, market cap floor, liquidity floor).
CREATE TABLE IF NOT EXISTS settings (
    key         VARCHAR(128) PRIMARY KEY,
    value       JSONB NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO settings (key, value) VALUES
    ('min_order_value_cr', '500'),
    ('min_market_cap_cr', '500'),
    ('min_daily_liquidity_cr', '1'),
    ('min_volume_spike_ratio', '2'),
    ('tier1_reasoning_provider', '"mock"'),
    ('tier2_extraction_provider', '"mock"'),
    ('zerodha_provider', '"mock"'),
    ('telegram_provider', '"mock"')
ON CONFLICT (key) DO NOTHING;
