import { MarketValidationResult } from "../../types";

/** Interface for the Zerodha Kite Connect WebSocket/REST client. Implement
 * a real class (using the `kiteconnect` npm package + KITE_* env vars) and
 * register it in factory.ts to go live - callers never change.
 */
export interface ZerodhaClient {
  checkTicker(ticker: string): Promise<MarketValidationResult>;
}
