import { Router } from "express";
import { pool } from "../db/pool";

export const companiesRouter = Router();

companiesRouter.get("/", async (_req, res) => {
  const { rows } = await pool.query("SELECT * FROM companies ORDER BY ticker ASC");
  res.json(rows);
});
