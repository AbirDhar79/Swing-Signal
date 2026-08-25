import { TelegramNotifier } from "./TelegramNotifier.interface";

/** Logs the alert instead of calling the real Telegram Bot API. Swap in a
 * RealTelegramNotifier that POSTs to https://api.telegram.org/bot<token>/sendMessage
 * once TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set, and register it in factory.ts.
 */
export class MockTelegramNotifier implements TelegramNotifier {
  async send(message: string): Promise<{ success: boolean; provider: string }> {
    console.log(`[mock-telegram] ${message}`);
    return { success: true, provider: "mock" };
  }
}
