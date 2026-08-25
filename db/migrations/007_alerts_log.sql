-- Audit trail of every alert sent out (Telegram today, sandbox order API later).
CREATE TABLE IF NOT EXISTS alerts_log (
    id         SERIAL PRIMARY KEY,
    signal_id  INTEGER NOT NULL REFERENCES signals (id) ON DELETE CASCADE,
    channel    VARCHAR(32) NOT NULL DEFAULT 'telegram', -- 'telegram' | 'sandbox_order_api'
    message    TEXT NOT NULL,
    provider   VARCHAR(64) NOT NULL DEFAULT 'mock',
    success    BOOLEAN NOT NULL DEFAULT TRUE,
    sent_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alerts_log_signal_id ON alerts_log (signal_id);
CREATE INDEX IF NOT EXISTS idx_alerts_log_sent_at ON alerts_log (sent_at DESC);
