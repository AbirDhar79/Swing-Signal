import { CatalystScoreResult } from "../../types";

export interface TierOneInput {
  extractedEventId: number;
  ticker: string;
  eventType: string;
}

/** Interface for the high-reasoning Tier-1 LLM (Claude 3.5 Sonnet / Gemini
 * Pro in production). Implement a new class against this interface and
 * register it in factory.ts to go live - nothing else changes.
 */
export interface TierOneReasoner {
  evaluate(input: TierOneInput): Promise<CatalystScoreResult>;
}
