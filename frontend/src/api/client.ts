import {
  AlertLogEntry,
  Company,
  Disclosure,
  SettingsResponse,
  Signal,
  SignalDetail,
} from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!response.ok) {
    throw new Error(`Request to ${path} failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export const api = {
  getSignals: () => request<Signal[]>("/signals"),
  getSignal: (id: number | string) => request<SignalDetail>(`/signals/${id}`),
  getDisclosures: () => request<Disclosure[]>("/disclosures"),
  getAlerts: () => request<AlertLogEntry[]>("/alerts"),
  getCompanies: () => request<Company[]>("/companies"),
  getSettings: () => request<SettingsResponse>("/settings"),
  updateSettings: (updates: Record<string, unknown>) =>
    request<SettingsResponse>("/settings", { method: "PUT", body: JSON.stringify(updates) }),
};
