import { pool } from "../../db/pool";
import { CapitalSafeguardResult, MarketValidationResult } from "../../types";
import { getSetting } from "../settingsRepo";

/** Implements the "Key Rules to Safeguard Capital" from the architecture doc:
 * never let a signal through for auto-trading if the company is below the
 * market-cap / liquidity floor, or if the stock is currently locked at a
 * circuit limit (a single illiquid position can trap capital).
 */
export async function evaluateCapitalSafeguard(
  ticker: string,
  marketValidation: MarketValidationResult
): Promise<CapitalSafeguardResult> {
  const minMarketCapCr = Number(await getSetting("min_market_cap_cr", 500));
  const minLiquidityCr = Number(await getSetting("min_daily_liquidity_cr", 1));

  const { rows } = await pool.query<{ market_cap_cr: number | null; avg_daily_liquidity_cr: number | null }>(
    "SELECT market_cap_cr, avg_daily_liquidity_cr FROM companies WHERE ticker = $1",
    [ticker]
  );
  const company = rows[0];

  if (marketValidation.atCircuitLimit) {
    return { passed: false, reason: "Stock is currently at a 5% circuit limit lockup - capital could be trapped." };
  }

  if (!company) {
    return { passed: false, reason: `No market-cap/liquidity data on file for ${ticker} - cannot safely clear the safeguard.` };
  }

  if (company.market_cap_cr === null || company.market_cap_cr < minMarketCapCr) {
    return {
      passed: false,
      reason: `Market cap ${company.market_cap_cr ?? "unknown"} Cr is below the ₹${minMarketCapCr} Cr floor.`,
    };
  }

  if (company.avg_daily_liquidity_cr === null || company.avg_daily_liquidity_cr < minLiquidityCr) {
    return {
      passed: false,
      reason: `Average daily liquidity ${company.avg_daily_liquidity_cr ?? "unknown"} Cr is below the ₹${minLiquidityCr} Cr floor.`,
    };
  }

  return { passed: true };
}
