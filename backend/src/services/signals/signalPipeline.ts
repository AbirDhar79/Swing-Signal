import { pool } from "../../db/pool";
import { ActionableEventMessage, SignalRecord } from "../../types";
import { broadcast } from "../../websocket/wsServer";
import { getTierOneReasoner } from "../llm/factory";
import { evaluateCapitalSafeguard } from "../rules/capitalSafeguard";
import { getTelegramNotifier } from "../telegram/factory";
import { getZerodhaClient } from "../zerodha/factory";

/** The core orchestration step: consumes one actionable event published by
 * the Python ingestion service and runs it through Tier-1 reasoning ->
 * Zerodha market validation -> capital safeguard rules -> persistence ->
 * alerting -> real-time dashboard broadcast.
 */
export async function handleActionableEvent(message: ActionableEventMessage): Promise<void> {
  console.log(`[signals] handling actionable event for ${message.ticker} (${message.event_type})`);

  const [catalyst, marketValidation] = await Promise.all([
    getTierOneReasoner().evaluate({
      extractedEventId: message.extracted_event_id,
      ticker: message.ticker,
      eventType: message.event_type,
    }),
    getZerodhaClient().checkTicker(message.ticker),
  ]);

  const catalystScoreRow = await pool.query<{ id: number }>(
    `INSERT INTO catalyst_scores
       (extracted_event_id, score, reasoning_text, fundamentals_check, circuit_limit_check, reasoning_provider)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      message.extracted_event_id,
      catalyst.score,
      catalyst.reasoningText,
      JSON.stringify(catalyst.fundamentalsCheck),
      JSON.stringify(catalyst.circuitLimitCheck),
      catalyst.provider,
    ]
  );

  const marketValidationRow = await pool.query<{ id: number }>(
    `INSERT INTO market_validation
       (ticker, avg_20day_volume, current_volume, volume_spike_ratio, price_action_confirmed, at_circuit_limit, provider)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      message.ticker,
      marketValidation.avg20DayVolume,
      marketValidation.currentVolume,
      marketValidation.volumeSpikeRatio,
      marketValidation.priceActionConfirmed,
      marketValidation.atCircuitLimit,
      marketValidation.provider,
    ]
  );

  const safeguard = await evaluateCapitalSafeguard(message.ticker, marketValidation);
  const marketValidated = marketValidation.priceActionConfirmed && marketValidation.volumeSpikeRatio >= 2;
  const analysisPassed =
    (message.fundamentals_passed ?? true) && (message.technicals_passed ?? true);

  let status: SignalRecord["status"] = "rejected";
  let rejectionReason: string | null = null;

  if (!safeguard.passed) {
    rejectionReason = safeguard.reason ?? "Capital safeguard rule failed";
  } else if (!marketValidated) {
    rejectionReason = `Volume spike ${marketValidation.volumeSpikeRatio}x did not clear the 2x threshold, or price action unconfirmed.`;
  } else if (!analysisPassed) {
    rejectionReason =
      message.analysis_summary ??
      "Free Yahoo FA/TA failed a light gate (extended P/E, overbought RSI, or price well below SMA20).";
  } else {
    status = "validated";
  }

  const signalRow = await pool.query<SignalRecord>(
    `INSERT INTO signals
       (ticker, extracted_event_id, catalyst_score_id, market_validation_id, stock_analysis_id,
        catalyst_score, market_validated, capital_safeguard_passed, analysis_passed, status, rejection_reason)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING *`,
    [
      message.ticker,
      message.extracted_event_id,
      catalystScoreRow.rows[0].id,
      marketValidationRow.rows[0].id,
      message.stock_analysis_id ?? null,
      catalyst.score,
      marketValidated,
      safeguard.passed,
      analysisPassed,
      status,
      rejectionReason,
    ]
  );

  const signal = signalRow.rows[0];
  broadcast("signal.created", signal);

  if (status === "validated") {
    const alertMessage =
      `🚨 ${message.ticker}: ${message.event_type.replace(/_/g, " ")} - ` +
      `catalyst score ${catalyst.score}/100, volume spike ${marketValidation.volumeSpikeRatio}x. ` +
      (message.analysis_summary ? `${message.analysis_summary}. ` : "") +
      "Capital safeguard checks passed.";

    const result = await getTelegramNotifier().send(alertMessage);

    await pool.query(
      `INSERT INTO alerts_log (signal_id, channel, message, provider, success) VALUES ($1, $2, $3, $4, $5)`,
      [signal.id, "telegram", alertMessage, result.provider, result.success]
    );

    await pool.query("UPDATE signals SET status = 'alerted', updated_at = now() WHERE id = $1", [signal.id]);
    signal.status = "alerted";
    broadcast("signal.alerted", signal);
  }
}
