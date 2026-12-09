import api from "../../utils/axios";

export interface RateHistoryEntry {
  id: string;
  metalName: string;
  purityName: string;
  ratePerGram: number;
  recordedAt: string;
  recordedBy: string;
}

export interface CategoryMakingCharge {
  categoryId: string;
  categoryName: string;
  defaultMakingChargeType: string;
  defaultMakingChargeValue: number;
}

// Shape actually returned by GET /admin/rates (ProductService RateSummary)
interface RateSummaryResponse {
  metalPurityId: string;
  metalName: string;
  purityName: string;
  currentRate: number | null;
  lastUpdatedAt: string | null;
  recentHistory: {
    rate: number;
    previousRate: number | null;
    changedBy: string;
    changedAt: string;
  }[];
}

// Backend has /admin/rates (GET), not /admin/rates/history.
// It returns one summary per purity; flatten it into history rows for the page.
// Purities with no recorded changes yet show their current rate as a single row.
export const getGoldRateHistory = (days?: number): Promise<RateHistoryEntry[]> =>
  api
    .get<RateSummaryResponse[]>("/admin/rates", { params: { historyDays: days ?? 30 } })
    .then((r) =>
      (r.data ?? []).flatMap((s) => {
        if (s.recentHistory?.length) {
          return s.recentHistory.map((h, i) => ({
            id: `${s.metalPurityId}-${i}`,
            metalName: s.metalName,
            purityName: s.purityName,
            ratePerGram: h.rate,
            recordedAt: h.changedAt,
            recordedBy: h.changedBy || "—",
          }));
        }
        if (s.currentRate == null) return [];
        return [
          {
            id: `${s.metalPurityId}-current`,
            metalName: s.metalName,
            purityName: s.purityName,
            ratePerGram: s.currentRate,
            recordedAt: s.lastUpdatedAt ?? new Date().toISOString(),
            recordedBy: "—",
          },
        ];
      })
    );

export const getCategoryMakingCharges = (): Promise<CategoryMakingCharge[]> =>
  api.get("/admin/categories/making-charges").then((r) => r.data);

export const updateCategoryMakingCharge = (
  categoryId: string,
  payload: { defaultMakingChargeType: string; defaultMakingChargeValue: number }
): Promise<void> =>
  api.patch(`/admin/categories/${categoryId}/making-charge`, payload).then(() => {});
