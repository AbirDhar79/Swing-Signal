export interface TelegramNotifier {
  send(message: string): Promise<{ success: boolean; provider: string }>;
}
