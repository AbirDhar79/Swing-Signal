import { pool } from "../../db/pool";
import { CatalystScoreResult } from "../../types";
import { TierOneInput, TierOneReasoner } from "./TierOneReasoner.interface";

const EVENT_TYPE_BASE_SCORE: Record<string, number> = {
  order_win: 55,
  contract_win: 55,
  fda_approval: 65,
  merger_acquisition: 50,
  guidance_update: 40,
  routine: 5,
  other: 20,
};

/** Deterministic-but-varied stand-in for Claude/Gemini. Pulls the extracted
 * event's order value from Postgres to bias the score (a bigger order
 * relative to ₹500 Cr materiality bar scores higher), same contract a real
 * reasoning LLM call would have to honor.
 */
export class MockTierOneReasoner implements TierOneReasoner {
  async evaluate(input: TierOneInput): Promise<CatalystScoreResult> {
    const { rows } = await pool.query<{ order_value_cr: number | null; management_guidance: string | null }>(
      "SELECT order_value_cr, management_guidance FROM extracted_events WHERE id = $1",
      [input.extractedEventId]
    );
    const orderValueCr = rows[0]?.order_value_cr ?? null;
    const guidance = rows[0]?.management_guidance ?? null;

    let score = EVENT_TYPE_BASE_SCORE[input.eventType] ?? 20;

    if (orderValueCr !== null) {
      if (orderValueCr >= 500) score += 25;
      else if (orderValueCr >= 200) score += 10;
      else score -= 10;
    }
    if (guidance) score += 5;

    score += Math.round((Math.random() - 0.5) * 10); // simulate reasoning variance
    score = Math.max(0, Math.min(100, score));

    const fundamentalsCheck = {
      order_value_cr: orderValueCr,
      materiality_bar_cr: 500,
      passes_materiality: orderValueCr !== null ? orderValueCr >= 500 : false,
    };
    const circuitLimitCheck = {
      note: "Circuit-limit status is confirmed independently by the Zerodha market-validation stage.",
    };

    return {
      score,
      reasoningText:
        `[mock-tier1] Event type '${input.eventType}' for ${input.ticker} scored ${score}/100. ` +
        `Order value: ${orderValueCr ?? "n/a"} Cr vs ₹500 Cr materiality bar. ` +
        "Swap TIER1_REASONING_PROVIDER=claude|gemini in .env for real reasoning.",
      fundamentalsCheck,
      circuitLimitCheck,
      provider: "mock",
    };
  }
}
