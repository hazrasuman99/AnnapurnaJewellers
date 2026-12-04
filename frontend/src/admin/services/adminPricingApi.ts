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

// Backend has /admin/rates (GET), not /admin/rates/history
export const getGoldRateHistory = (days?: number): Promise<RateHistoryEntry[]> =>
  api.get("/admin/rates", { params: { days: days ?? 30 } }).then((r) => r.data);

export const getCategoryMakingCharges = (): Promise<CategoryMakingCharge[]> =>
  api.get("/admin/categories/making-charges").then((r) => r.data);

export const updateCategoryMakingCharge = (
  categoryId: string,
  payload: { defaultMakingChargeType: string; defaultMakingChargeValue: number }
): Promise<void> =>
  api.patch(`/admin/categories/${categoryId}/making-charge`, payload).then(() => {});
