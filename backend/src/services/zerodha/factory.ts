import { config } from "../../config";
import { ZerodhaClient } from "./ZerodhaClient.interface";
import { MockZerodhaClient } from "./MockZerodhaClient";

let instance: ZerodhaClient | null = null;

export function getZerodhaClient(): ZerodhaClient {
  if (!instance) {
    switch (config.zerodhaProvider) {
      case "mock":
        instance = new MockZerodhaClient();
        break;
      default:
        throw new Error(
          `Zerodha provider '${config.zerodhaProvider}' is not wired yet - ` +
            "implement ZerodhaClient (e.g. using the `kiteconnect` package) and register it in factory.ts"
        );
    }
  }
  return instance;
}
