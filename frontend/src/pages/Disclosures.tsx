import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Disclosure } from "../api/types";

export function Disclosures() {
  const [disclosures, setDisclosures] = useState<Disclosure[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<string>("all");

  useEffect(() => {
    api
      .getDisclosures()
      .then(setDisclosures)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filtered =
    sourceFilter === "all" ? disclosures : disclosures.filter((d) => d.source === sourceFilter);

  return (
    <div>
      <div className="page-header">
        <h1>Disclosures Feed</h1>
        <p className="page-subtitle">
          Raw BSE/NSE Reg 30 filings and Google News items as ingested, before/after Tier-2 extraction.
        </p>
      </div>

      <div className="filter-bar">
        <label>
          Source:{" "}
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="bse_nse_feed">BSE/NSE feed</option>
            <option value="google_news_rss">Google News RSS</option>
          </select>
        </label>
      </div>

      {loading && <p>Loading disclosures...</p>}
      {error && <p className="error-text">Failed to load disclosures: {error}</p>}

      {!loading && !error && (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr>
                <th>Received</th>
                <th>Source</th>
                <th>Ticker</th>
                <th>Title</th>
                <th>Category</th>
                <th>Actionable</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-cell">
                    No disclosures ingested yet.
                  </td>
                </tr>
              )}
              {filtered.map((d) => (
                <tr key={d.id}>
                  <td>{new Date(d.received_at).toLocaleString()}</td>
                  <td>{d.source}</td>
                  <td>{d.ticker ?? "-"}</td>
                  <td className="title-cell">{d.title}</td>
                  <td>{d.category ?? "-"}</td>
                  <td>{d.actionable_catalyst ? "✅" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
