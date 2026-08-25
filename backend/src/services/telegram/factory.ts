import { config } from "../../config";
import { TelegramNotifier } from "./TelegramNotifier.interface";
import { MockTelegramNotifier } from "./MockTelegramNotifier";

let instance: TelegramNotifier | null = null;

export function getTelegramNotifier(): TelegramNotifier {
  if (!instance) {
    switch (config.telegramProvider) {
      case "mock":
        instance = new MockTelegramNotifier();
        break;
      default:
        throw new Error(
          `Telegram provider '${config.telegramProvider}' is not wired yet - ` +
            "implement TelegramNotifier and register it in factory.ts"
        );
    }
  }
  return instance;
}
