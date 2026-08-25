import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { AlertLogEntry } from "../api/types";

export function AlertsLog() {
  const [alerts, setAlerts] = useState<AlertLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAlerts()
      .then(setAlerts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-header">
        <h1>Alerts Log</h1>
        <p className="page-subtitle">
          Every alert sent via the Telegram notifier (mocked - logged here instead of a real chat).
        </p>
      </div>

      {loading && <p>Loading alerts...</p>}
      {error && <p className="error-text">Failed to load alerts: {error}</p>}

      {!loading && !error && (
        <div className="card">
          {alerts.length === 0 ? (
            <p className="empty-cell">No alerts sent yet.</p>
          ) : (
            <ul className="alert-list">
              {alerts.map((alert) => (
                <li key={alert.id}>
                  <div className="alert-list-header">
                    <Link to={`/signals/${alert.signal_id}`} className="ticker-link">
                      {alert.ticker}
                    </Link>
                    <span>{new Date(alert.sent_at).toLocaleString()}</span>
                  </div>
                  <p>{alert.message}</p>
                  <span className="alert-list-meta">
                    via {alert.channel} ({alert.provider}) - {alert.success ? "delivered" : "failed"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
