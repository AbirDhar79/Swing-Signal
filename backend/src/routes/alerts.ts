import { Router } from "express";
import { pool } from "../db/pool";

export const alertsRouter = Router();

alertsRouter.get("/", async (req, res) => {
  const limit = Number(req.query.limit ?? 100);
  const { rows } = await pool.query(
    `SELECT a.*, s.ticker, s.catalyst_score
     FROM alerts_log a
     JOIN signals s ON s.id = a.signal_id
     ORDER BY a.sent_at DESC
     LIMIT $1`,
    [limit]
  );
  res.json(rows);
});
