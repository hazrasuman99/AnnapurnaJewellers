import api from "../../utils/axios";

/**
 * Rate Centre (PRD MOD-14 / MOD-15 / MOD-16).
 * Every call goes through the gateway (utils/axios), never to a service port directly.
 */

// ── Metals (gold & silver) ───────────────────────────────────────────────────

export interface MetalRateSummary {
  metalPurityId: string;
  metalName: string;
  purityName: string;
  purityFactor: number;
  currentRate: number | null;
  lastUpdatedAt: string | null;
  recentHistory: { rate: number; previousRate: number | null; changedBy: string; changedAt: string }[];
}

export interface Metal {
  id: string;
  name: string;
}

export interface RateUpdateResponse {
  message: string;
  previousRate: number | null;
  newRate: number;
  warning: string | null;
}

export const getMetalRates = (): Promise<MetalRateSummary[]> =>
  api.get<MetalRateSummary[]>("/admin/rates", { params: { historyDays: 30 } }).then((r) => r.data ?? []);

export const getMetals = (): Promise<Metal[]> =>
  api.get<Metal[]>("/master/metals").then((r) => r.data ?? []);

export const updateMetalRate = (metalPurityId: string, pricePerGram: number): Promise<RateUpdateResponse> =>
  api.post<RateUpdateResponse>("/admin/market-rates", { metalPurityId, pricePerGram }).then((r) => r.data);

export const addPurity = (metalId: string, name: string, purityFactor: number): Promise<void> =>
  api.post(`/admin/metals/${metalId}/purities`, { name, purityFactor }).then(() => {});

// ── Diamonds (4Cs) ───────────────────────────────────────────────────────────
// The price engine matches Cut / Color / Clarity as exact strings, so the grades
// below are the single vocabulary for diamond rates. Carat (the 4th C) is the
// stone weight on each variant, multiplied by the rate per carat.

export const DIAMOND_CUTS = ["Excellent", "Very Good", "Good", "Fair"];
export const DIAMOND_COLORS = ["D", "E", "F", "G", "H", "I", "J", "K"];
export const DIAMOND_CLARITIES = ["FL", "IF", "VVS1", "VVS2", "VS1", "VS2", "SI1", "SI2", "I1"];

export interface DiamondRate {
  id: string;
  cut: string;
  color: string;
  clarity: string;
  ratePerCarat: number;
  updatedAt: string;
}

export const getDiamondRates = (): Promise<DiamondRate[]> =>
  api.get<DiamondRate[]>("/admin/diamond-rates").then((r) => r.data ?? []);

export const upsertDiamondRate = (
  cut: string,
  color: string,
  clarity: string,
  ratePerCarat: number
): Promise<void> =>
  api.post("/admin/diamond-rates", { cut, color, clarity, ratePerCarat }).then(() => {});

// ── Gemstones ────────────────────────────────────────────────────────────────

export const GEMSTONE_SUGGESTIONS = [
  "Ruby", "Emerald", "Sapphire", "Pearl", "Coral",
  "Hessonite", "Cat's Eye", "Yellow Sapphire", "Blue Sapphire",
];
export const GEMSTONE_QUALITIES = ["AAA", "AA", "A", "Commercial"];
export const GEMSTONE_UNITS = ["Ratti", "Carat"];

export interface GemstoneRate {
  id: string;
  gemstoneType: string;
  quality: string;
  ratePerUnit: number;
  rateUnit: string;
  updatedAt: string;
}

export const getGemstoneRates = (): Promise<GemstoneRate[]> =>
  api.get<GemstoneRate[]>("/admin/gemstone-rates").then((r) => r.data ?? []);

export const upsertGemstoneRate = (
  gemstoneType: string,
  quality: string,
  ratePerUnit: number,
  rateUnit: string
): Promise<void> =>
  api.post("/admin/gemstone-rates", { gemstoneType, quality, ratePerUnit, rateUnit }).then(() => {});

/** Pulls a readable message out of an axios error. */
export function errorMessage(err: unknown): string {
  const e = err as { response?: { data?: unknown }; message?: string };
  const body = e?.response?.data as { error?: string; message?: string; title?: string } | string | undefined;
  if (typeof body === "string" && body) return body;
  if (body && typeof body === "object") return body.error || body.message || body.title || "Request failed";
  return e?.message || "Request failed";
}
