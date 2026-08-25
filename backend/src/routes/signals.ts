import { Router } from "express";
import { pool } from "../db/pool";

export const signalsRouter = Router();

signalsRouter.get("/", async (req, res) => {
  const limit = Number(req.query.limit ?? 100);
  const { rows } = await pool.query(
    `SELECT s.*, ee.event_type, ee.order_value_cr, ee.management_guidance
     FROM signals s
     LEFT JOIN extracted_events ee ON ee.id = s.extracted_event_id
     ORDER BY s.created_at DESC
     LIMIT $1`,
    [limit]
  );
  res.json(rows);
});

signalsRouter.get("/:id", async (req, res) => {
  const { id } = req.params;

  const signalResult = await pool.query(
    `SELECT s.*, ee.event_type, ee.order_value_cr, ee.management_guidance, ee.raw_json AS extraction_raw_json
     FROM signals s
     LEFT JOIN extracted_events ee ON ee.id = s.extracted_event_id
     WHERE s.id = $1`,
    [id]
  );
  if (signalResult.rows.length === 0) {
    return res.status(404).json({ error: "Signal not found" });
  }
  const signal = signalResult.rows[0];

  const [catalystResult, marketResult, disclosureResult, alertsResult, analysisResult] = await Promise.all([
    pool.query("SELECT * FROM catalyst_scores WHERE id = $1", [signal.catalyst_score_id]),
    pool.query("SELECT * FROM market_validation WHERE id = $1", [signal.market_validation_id]),
    pool.query(
      `SELECT d.* FROM disclosures d
       JOIN extracted_events ee ON ee.disclosure_id = d.id
       WHERE ee.id = $1`,
      [signal.extracted_event_id]
    ),
    pool.query("SELECT * FROM alerts_log WHERE signal_id = $1 ORDER BY sent_at DESC", [signal.id]),
    pool.query("SELECT * FROM stock_analysis WHERE id = $1", [signal.stock_analysis_id]),
  ]);

  res.json({
    ...signal,
    catalystScore: catalystResult.rows[0] ?? null,
    marketValidation: marketResult.rows[0] ?? null,
    stockAnalysis: analysisResult.rows[0] ?? null,
    disclosure: disclosureResult.rows[0] ?? null,
    alerts: alertsResult.rows,
  });
});
