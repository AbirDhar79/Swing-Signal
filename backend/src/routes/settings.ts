import { Router } from "express";
import { config } from "../config";
import { getAllSettings, setSetting } from "../services/settingsRepo";

export const settingsRouter = Router();

settingsRouter.get("/", async (_req, res) => {
  const settings = await getAllSettings();
  res.json({
    thresholds: settings,
    providers: {
      tier1Reasoning: config.tier1ReasoningProvider,
      zerodha: config.zerodhaProvider,
      telegram: config.telegramProvider,
      marketData: "yfinance",
    },
  });
});

settingsRouter.put("/", async (req, res) => {
  const updates = req.body as Record<string, unknown>;
  for (const [key, value] of Object.entries(updates)) {
    await setSetting(key, value);
  }
  const settings = await getAllSettings();
  res.json({ thresholds: settings });
});
