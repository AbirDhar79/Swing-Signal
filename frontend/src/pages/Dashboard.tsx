import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { Signal } from "../api/types";
import { ScoreBar } from "../components/ScoreBar";
import { StatusBadge } from "../components/StatusBadge";
import { useSignalStream } from "../context/WebSocketContext";

export function Dashboard() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { lastMessage } = useSignalStream();

  useEffect(() => {
    api
      .getSignals()
      .then(setSignals)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!lastMessage) return;
    if (lastMessage.type === "signal.created" || lastMessage.type === "signal.alerted") {
      const incoming = lastMessage.payload as Signal;
      setSignals((prev) => {
        const withoutExisting = prev.filter((s) => s.id !== incoming.id);
        return [incoming, ...withoutExisting].slice(0, 200);
      });
    }
  }, [lastMessage]);

  const validatedCount = signals.filter((s) => s.status === "alerted" || s.status === "validated").length;
  const rejectedCount = signals.filter((s) => s.status === "rejected").length;

  return (
    <div>
      <div className="page-header">
        <h1>Signal Feed</h1>
        <p className="page-subtitle">
          Live catalyst signals from the Tier-1/Tier-2 LLM pipeline, validated against Zerodha market data.
        </p>
      </div>

      <div className="stat-cards">
        <div className="stat-card">
          <div className="stat-card-value">{signals.length}</div>
          <div className="stat-card-label">Signals evaluated</div>
        </div>
        <div className="stat-card stat-card-positive">
          <div className="stat-card-value">{validatedCount}</div>
          <div className="stat-card-label">Validated / alerted</div>
        </div>
        <div className="stat-card stat-card-negative">
          <div className="stat-card-value">{rejectedCount}</div>
          <div className="stat-card-label">Rejected by safeguards</div>
        </div>
      </div>

      {loading && <p>Loading signals...</p>}
      {error && <p className="error-text">Failed to load signals: {error}</p>}

      {!loading && !error && (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticker</th>
                <th>Event</th>
                <th>Catalyst score</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {signals.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-cell">
                    No signals yet - the ingestion service polls every few minutes. Trigger a manual
                    poll via the ingestion service's <code>/ingestion/trigger/bse-nse</code> endpoint to see one now.
                  </td>
                </tr>
              )}
              {signals.map((signal) => (
                <tr key={signal.id}>
                  <td>
                    <Link to={`/signals/${signal.id}`} className="ticker-link">
                      {signal.ticker}
                    </Link>
                  </td>
                  <td>{(signal.event_type ?? "-").replace(/_/g, " ")}</td>
                  <td>
                    <ScoreBar score={signal.catalyst_score} />
                  </td>
                  <td>
                    <StatusBadge status={signal.status} />
                  </td>
                  <td>{new Date(signal.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
