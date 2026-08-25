import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { SignalDetail as SignalDetailType } from "../api/types";
import { ScoreBar } from "../components/ScoreBar";
import { StatusBadge } from "../components/StatusBadge";

export function SignalDetail() {
  const { id } = useParams();
  const [signal, setSignal] = useState<SignalDetailType | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .getSignal(id)
      .then(setSignal)
      .catch((err) => setError(err.message));
  }, [id]);

  if (error) return <p className="error-text">Failed to load signal: {error}</p>;
  if (!signal) return <p>Loading...</p>;

  return (
    <div>
      <Link to="/" className="back-link">
        ← Back to dashboard
      </Link>

      <div className="page-header">
        <h1>
          {signal.ticker} <StatusBadge status={signal.status} />
        </h1>
        <p className="page-subtitle">{(signal.event_type ?? "").replace(/_/g, " ")}</p>
      </div>

      {signal.rejection_reason && (
        <div className="alert-box alert-box-warning">{signal.rejection_reason}</div>
      )}

      <div className="detail-grid">
        <section className="card">
          <h2>Tier-1 Catalyst Reasoning</h2>
          <ScoreBar score={signal.catalyst_score} />
          {signal.catalystScore && (
            <>
              <p className="reasoning-text">{signal.catalystScore.reasoning_text}</p>
              <dl className="kv-list">
                <dt>Provider</dt>
                <dd>{signal.catalystScore.reasoning_provider}</dd>
                <dt>Fundamentals check</dt>
                <dd>
                  <pre>{JSON.stringify(signal.catalystScore.fundamentals_check, null, 2)}</pre>
                </dd>
                <dt>Circuit limit check</dt>
                <dd>
                  <pre>{JSON.stringify(signal.catalystScore.circuit_limit_check, null, 2)}</pre>
                </dd>
              </dl>
            </>
          )}
        </section>

        <section className="card">
          <h2>Free fundamentals (Yahoo Finance)</h2>
          {signal.stockAnalysis ? (
            <dl className="kv-list">
              <dt>Yahoo symbol</dt>
              <dd>{signal.stockAnalysis.yahoo_symbol ?? "-"}</dd>
              <dt>Last price</dt>
              <dd>{signal.stockAnalysis.last_price ?? "n/a"}</dd>
              <dt>Market cap</dt>
              <dd>{signal.stockAnalysis.market_cap_cr ? `₹${signal.stockAnalysis.market_cap_cr} Cr` : "n/a"}</dd>
              <dt>Trailing P/E</dt>
              <dd>{signal.stockAnalysis.trailing_pe ?? "n/a"}</dd>
              <dt>Debt / equity</dt>
              <dd>{signal.stockAnalysis.debt_to_equity ?? "n/a"}</dd>
              <dt>Profit margin</dt>
              <dd>{signal.stockAnalysis.profit_margins ?? "n/a"}</dd>
              <dt>ROE</dt>
              <dd>{signal.stockAnalysis.return_on_equity ?? "n/a"}</dd>
              <dt>FA gate</dt>
              <dd>{signal.stockAnalysis.fundamentals_passed ? "Pass" : "Fail"}</dd>
              <dt>Provider</dt>
              <dd>{signal.stockAnalysis.provider}</dd>
            </dl>
          ) : (
            <p>No Yahoo fundamentals snapshot on this signal (older rows, or analysis ran after this event).</p>
          )}
        </section>

        <section className="card">
          <h2>Free technicals (Yahoo Finance)</h2>
          {signal.stockAnalysis ? (
            <>
              <p className="reasoning-text">{signal.stockAnalysis.summary}</p>
              <dl className="kv-list">
                <dt>RSI (14)</dt>
                <dd>{signal.stockAnalysis.rsi_14 ?? "n/a"}</dd>
                <dt>SMA 20</dt>
                <dd>{signal.stockAnalysis.sma_20 ?? "n/a"}</dd>
                <dt>Price vs SMA20</dt>
                <dd>{signal.stockAnalysis.price_vs_sma20_pct != null ? `${signal.stockAnalysis.price_vs_sma20_pct}%` : "n/a"}</dd>
                <dt>Volume vs 20-day</dt>
                <dd>{signal.stockAnalysis.volume_spike_ratio != null ? `${signal.stockAnalysis.volume_spike_ratio}x` : "n/a"}</dd>
                <dt>5-day return</dt>
                <dd>{signal.stockAnalysis.five_day_return_pct != null ? `${signal.stockAnalysis.five_day_return_pct}%` : "n/a"}</dd>
                <dt>TA gate</dt>
                <dd>{signal.stockAnalysis.technicals_passed ? "Pass" : "Fail"}</dd>
              </dl>
            </>
          ) : (
            <p>No Yahoo technical snapshot on this signal.</p>
          )}
        </section>

        <section className="card">
          <h2>Zerodha Market Validation</h2>
          {signal.marketValidation ? (
            <dl className="kv-list">
              <dt>20-day avg volume</dt>
              <dd>{signal.marketValidation.avg_20day_volume.toLocaleString()}</dd>
              <dt>Current volume</dt>
              <dd>{signal.marketValidation.current_volume.toLocaleString()}</dd>
              <dt>Volume spike ratio</dt>
              <dd>{signal.marketValidation.volume_spike_ratio}x</dd>
              <dt>Price action confirmed</dt>
              <dd>{signal.marketValidation.price_action_confirmed ? "Yes" : "No"}</dd>
              <dt>At circuit limit</dt>
              <dd>{signal.marketValidation.at_circuit_limit ? "Yes" : "No"}</dd>
              <dt>Provider</dt>
              <dd>{signal.marketValidation.provider}</dd>
            </dl>
          ) : (
            <p>No market validation recorded.</p>
          )}
        </section>

        <section className="card">
          <h2>Source Disclosure</h2>
          {signal.disclosure ? (
            <dl className="kv-list">
              <dt>Source</dt>
              <dd>{signal.disclosure.source}</dd>
              <dt>Title</dt>
              <dd>{signal.disclosure.title}</dd>
              <dt>Raw text</dt>
              <dd className="raw-text">{signal.disclosure.raw_text}</dd>
            </dl>
          ) : (
            <p>No disclosure linked.</p>
          )}
        </section>

        <section className="card">
          <h2>Extracted Event (Tier-2)</h2>
          <dl className="kv-list">
            <dt>Order value</dt>
            <dd>{signal.order_value_cr ? `₹${signal.order_value_cr} Cr` : "n/a"}</dd>
            <dt>Management guidance</dt>
            <dd>{signal.management_guidance ?? "n/a"}</dd>
          </dl>
        </section>

        <section className="card">
          <h2>Alerts sent</h2>
          {signal.alerts.length === 0 ? (
            <p>No alerts sent for this signal.</p>
          ) : (
            <ul className="alert-list">
              {signal.alerts.map((alert) => (
                <li key={alert.id}>
                  <strong>{alert.channel}</strong> via {alert.provider} at{" "}
                  {new Date(alert.sent_at).toLocaleString()}
                  <p>{alert.message}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
