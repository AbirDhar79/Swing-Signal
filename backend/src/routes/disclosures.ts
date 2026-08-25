import { Router } from "express";
import { pool } from "../db/pool";

export const disclosuresRouter = Router();

disclosuresRouter.get("/", async (req, res) => {
  const limit = Number(req.query.limit ?? 100);
  const { rows } = await pool.query(
    `SELECT d.*, ee.event_type, ee.actionable_catalyst, ee.order_value_cr
     FROM disclosures d
     LEFT JOIN extracted_events ee ON ee.disclosure_id = d.id
     ORDER BY d.received_at DESC
     LIMIT $1`,
    [limit]
  );
  res.json(rows);
});
