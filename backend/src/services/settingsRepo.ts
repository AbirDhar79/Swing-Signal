import { pool } from "../db/pool";

export async function getSetting<T = unknown>(key: string, fallback: T): Promise<T> {
  const { rows } = await pool.query<{ value: T }>("SELECT value FROM settings WHERE key = $1", [key]);
  return rows.length > 0 ? rows[0].value : fallback;
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await pool.query(
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`,
    [key, JSON.stringify(value)]
  );
}

export async function getAllSettings(): Promise<Record<string, unknown>> {
  const { rows } = await pool.query<{ key: string; value: unknown }>("SELECT key, value FROM settings");
  const result: Record<string, unknown> = {};
  for (const row of rows) result[row.key] = row.value;
  return result;
}
