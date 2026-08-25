import { useEffect, useState } from "react";
import { api } from "../api/client";
import { SettingsResponse } from "../api/types";

const THRESHOLD_LABELS: Record<string, string> = {
  min_order_value_cr: "Minimum order value (₹ Cr)",
  min_market_cap_cr: "Minimum market cap (₹ Cr)",
  min_daily_liquidity_cr: "Minimum daily liquidity (₹ Cr)",
  min_volume_spike_ratio: "Minimum volume spike ratio (x)",
};

export function Settings() {
  const [settings, setSettings] = useState<SettingsResponse | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  useEffect(() => {
    api
      .getSettings()
      .then((res) => {
        setSettings(res);
        const initialDraft: Record<string, string> = {};
        for (const key of Object.keys(THRESHOLD_LABELS)) {
          initialDraft[key] = String(res.thresholds[key] ?? "");
        }
        setDraft(initialDraft);
      })
      .catch((err) => setError(err.message));
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates: Record<string, number> = {};
      for (const [key, value] of Object.entries(draft)) {
        updates[key] = Number(value);
      }
      const res = await api.updateSettings(updates);
      setSettings((prev) => (prev ? { ...prev, thresholds: res.thresholds } : prev));
      setSavedAt(new Date());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (error) return <p className="error-text">Failed to load settings: {error}</p>;
  if (!settings) return <p>Loading...</p>;

  return (
    <div>
      <div className="page-header">
        <h1>Settings</h1>
        <p className="page-subtitle">Capital safeguard thresholds and provider status per integration.</p>
      </div>

      <div className="detail-grid">
        <section className="card">
          <h2>Capital safeguard thresholds</h2>
          {Object.entries(THRESHOLD_LABELS).map(([key, label]) => (
            <label key={key} className="settings-field">
              {label}
              <input
                type="number"
                value={draft[key] ?? ""}
                onChange={(e) => setDraft((prev) => ({ ...prev, [key]: e.target.value }))}
              />
            </label>
          ))}
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save thresholds"}
          </button>
          {savedAt && <p className="saved-note">Saved at {savedAt.toLocaleTimeString()}</p>}
        </section>

        <section className="card">
          <h2>Provider status</h2>
          <p className="page-subtitle">
            Every external integration runs on a mock provider until real API keys are configured
            in <code>backend/.env</code> and <code>ingestion-service/.env</code>. See{" "}
            <code>docs/ARCHITECTURE.md</code> for how to switch each one over.
          </p>
          <dl className="kv-list">
            <dt>Tier-1 reasoning LLM</dt>
            <dd>
              <span className="provider-pill">{settings.providers.tier1Reasoning}</span>
              <span className="page-subtitle"> paid slot, mocked for now</span>
            </dd>
            <dt>Zerodha Kite Connect</dt>
            <dd>
              <span className="provider-pill">{settings.providers.zerodha}</span>
              <span className="page-subtitle"> paid slot, mocked for now</span>
            </dd>
            <dt>Telegram notifier</dt>
            <dd>
              <span className="provider-pill">{settings.providers.telegram}</span>
              <span className="page-subtitle"> paid slot, mocked for now</span>
            </dd>
            <dt>Market data (FA/TA)</dt>
            <dd>
              <span className="provider-pill">{settings.providers.marketData ?? "yfinance"}</span>
              <span className="page-subtitle"> free Yahoo Finance now; Zerodha later for live ticks</span>
            </dd>
          </dl>
        </section>

        <section className="card">
          <h2>What Redis is for</h2>
          <p className="page-subtitle">
            Redis is not a stock-data API. It is a fast mailbox between Python and Node.
            The ingestion service drops an “actionable event” onto the <code>actionable_events</code> channel;
            the backend wakes up, runs scoring + Zerodha mock + FA/TA gates, then pushes the signal to this website.
            Postgres stores history. Redis only carries the live hand-off.
          </p>
        </section>
      </div>
    </div>
  );
}
