-- Tier-1 reasoning LLM output: the 0-100 catalyst score and supporting checks.
CREATE TABLE IF NOT EXISTS catalyst_scores (
    id                  SERIAL PRIMARY KEY,
    extracted_event_id  INTEGER NOT NULL REFERENCES extracted_events (id) ON DELETE CASCADE,
    score               NUMERIC(5, 2) NOT NULL CHECK (score >= 0 AND score <= 100),
    reasoning_text      TEXT,
    fundamentals_check  JSONB,
    circuit_limit_check JSONB,
    reasoning_provider  VARCHAR(64) NOT NULL DEFAULT 'mock', -- 'mock' | 'claude' | 'gpt' | 'gemini'
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalyst_scores_event_id ON catalyst_scores (extracted_event_id);
