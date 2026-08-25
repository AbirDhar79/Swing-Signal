import { MarketValidationResult } from "../../types";
import { ZerodhaClient } from "./ZerodhaClient.interface";

/** Stand-in for the real Kite Connect WebSocket feed. Generates plausible
 * 20-day-average-volume vs current-volume figures and a circuit-limit flag,
 * matching the exact shape a real Kite integration would return.
 */
export class MockZerodhaClient implements ZerodhaClient {
  async checkTicker(ticker: string): Promise<MarketValidationResult> {
    const avg20DayVolume = Math.round(100_000 + Math.random() * 4_900_000);
    // Bias towards a genuine spike ~40% of the time so the dashboard has
    // interesting validated signals to show, matching a real breakout mix.
    const spikeMultiplier = Math.random() < 0.4 ? 2 + Math.random() * 3 : 0.4 + Math.random() * 1.6;
    const currentVolume = Math.round(avg20DayVolume * spikeMultiplier);
    const volumeSpikeRatio = Math.round((currentVolume / avg20DayVolume) * 100) / 100;

    // Real check would be: is the LTP pinned at the 5% band with no sellers?
    const atCircuitLimit = Math.random() < 0.05;
    const priceActionConfirmed = volumeSpikeRatio >= 2 && !atCircuitLimit;

    return {
      ticker,
      avg20DayVolume,
      currentVolume,
      volumeSpikeRatio,
      priceActionConfirmed,
      atCircuitLimit,
      provider: "mock",
    };
  }
}
