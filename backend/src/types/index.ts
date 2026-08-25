export interface ActionableEventMessage {
  disclosure_id: number;
  extracted_event_id: number;
  ticker: string;
  event_type: string;
  actionable_catalyst: boolean;
  stock_analysis_id?: number;
  fundamentals_passed?: boolean;
  technicals_passed?: boolean;
  analysis_provider?: string;
  analysis_summary?: string;
}

export interface CatalystScoreResult {
  score: number; // 0-100
  reasoningText: string;
  fundamentalsCheck: Record<string, unknown>;
  circuitLimitCheck: Record<string, unknown>;
  provider: string;
}

export interface MarketValidationResult {
  ticker: string;
  avg20DayVolume: number;
  currentVolume: number;
  volumeSpikeRatio: number;
  priceActionConfirmed: boolean;
  atCircuitLimit: boolean;
  provider: string;
}

export interface CapitalSafeguardResult {
  passed: boolean;
  reason?: string;
}

export interface SignalRecord {
  id: number;
  ticker: string;
  extracted_event_id: number | null;
  catalyst_score_id: number | null;
  market_validation_id: number | null;
  catalyst_score: number | null;
  market_validated: boolean;
  capital_safeguard_passed: boolean;
  analysis_passed: boolean;
  stock_analysis_id: number | null;
  status: "pending" | "validated" | "rejected" | "alerted";
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}
