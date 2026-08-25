export type SignalStatus = "pending" | "validated" | "rejected" | "alerted";

export interface Signal {
  id: number;
  ticker: string;
  extracted_event_id: number | null;
  catalyst_score_id: number | null;
  market_validation_id: number | null;
  catalyst_score: number | null;
  market_validated: boolean;
  capital_safeguard_passed: boolean;
  analysis_passed?: boolean;
  stock_analysis_id?: number | null;
  status: SignalStatus;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  event_type?: string;
  order_value_cr?: number | null;
  management_guidance?: string | null;
}

export interface CatalystScore {
  id: number;
  extracted_event_id: number;
  score: string | number;
  reasoning_text: string;
  fundamentals_check: Record<string, unknown>;
  circuit_limit_check: Record<string, unknown>;
  reasoning_provider: string;
  created_at: string;
}

export interface MarketValidation {
  id: number;
  ticker: string;
  avg_20day_volume: number;
  current_volume: number;
  volume_spike_ratio: string | number;
  price_action_confirmed: boolean;
  at_circuit_limit: boolean;
  provider: string;
  checked_at: string;
}

export interface Disclosure {
  id: number;
  source: string;
  ticker: string | null;
  title: string;
  raw_text: string | null;
  pdf_url: string | null;
  category: string | null;
  is_scanned_pdf: boolean;
  received_at: string;
  event_type?: string | null;
  actionable_catalyst?: boolean | null;
  order_value_cr?: number | null;
}

export interface StockAnalysis {
  id: number;
  ticker: string;
  yahoo_symbol: string | null;
  provider: string;
  last_price: number | string | null;
  market_cap_cr: number | string | null;
  trailing_pe: number | string | null;
  debt_to_equity: number | string | null;
  profit_margins: number | string | null;
  return_on_equity: number | string | null;
  rsi_14: number | string | null;
  sma_20: number | string | null;
  price_vs_sma20_pct: number | string | null;
  volume_spike_ratio: number | string | null;
  five_day_return_pct: number | string | null;
  fundamentals_passed: boolean;
  technicals_passed: boolean;
  summary: string | null;
  created_at: string;
}

export interface AlertLogEntry {
  id: number;
  signal_id: number;
  channel: string;
  message: string;
  provider: string;
  success: boolean;
  sent_at: string;
  ticker: string;
  catalyst_score: string | number;
}

export interface SignalDetail extends Signal {
  catalystScore: CatalystScore | null;
  marketValidation: MarketValidation | null;
  stockAnalysis?: StockAnalysis | null;
  disclosure: Disclosure | null;
  alerts: AlertLogEntry[];
  extraction_raw_json?: Record<string, unknown>;
}

export interface SettingsResponse {
  thresholds: Record<string, unknown>;
  providers: {
    tier1Reasoning: string;
    zerodha: string;
    telegram: string;
    marketData?: string;
  };
}

export interface Company {
  id: number;
  ticker: string;
  name: string;
  exchange: string;
  sector: string | null;
  market_cap_cr: number | null;
  avg_daily_liquidity_cr: number | null;
}
