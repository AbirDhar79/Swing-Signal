import "dotenv/config";

function envOr(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const config = {
  port: Number(envOr("PORT", "4000")),
  databaseUrl: envOr("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/stockmarket"),
  redisUrl: envOr("REDIS_URL", "redis://localhost:6379/0"),
  frontendOrigin: envOr("FRONTEND_ORIGIN", "http://localhost:5173"),

  tier1ReasoningProvider: envOr("TIER1_REASONING_PROVIDER", "mock"),
  anthropicApiKey: envOr("ANTHROPIC_API_KEY", ""),
  openaiApiKey: envOr("OPENAI_API_KEY", ""),

  zerodhaProvider: envOr("ZERODHA_PROVIDER", "mock"),
  kiteApiKey: envOr("KITE_API_KEY", ""),
  kiteApiSecret: envOr("KITE_API_SECRET", ""),
  kiteAccessToken: envOr("KITE_ACCESS_TOKEN", ""),

  telegramProvider: envOr("TELEGRAM_PROVIDER", "mock"),
  telegramBotToken: envOr("TELEGRAM_BOT_TOKEN", ""),
  telegramChatId: envOr("TELEGRAM_CHAT_ID", ""),
};
