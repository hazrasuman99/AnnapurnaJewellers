import api from "../../utils/axios";

export interface AdminCoupon {
  id: string;
  code: string;
  discountType: "Percent" | "Fixed";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount: number | null;
  applicableToAll: boolean;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export interface CreateCouponPayload {
  code: string;
  discountType: "Percent" | "Fixed";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number;
  applicableToAll: boolean;
  usageLimit?: number;
  expiresAt?: string;
}

export const getAdminCoupons = (): Promise<AdminCoupon[]> =>
  api.get("/admin/coupons").then((r) => r.data);

export const createCoupon = (payload: CreateCouponPayload): Promise<AdminCoupon> =>
  api.post("/admin/coupons", payload).then((r) => r.data);

export const updateCoupon = (id: string, payload: Partial<CreateCouponPayload & { isActive: boolean }>): Promise<AdminCoupon> =>
  api.patch(`/admin/coupons/${id}`, payload).then((r) => r.data);

export const deleteCoupon = (id: string): Promise<void> =>
  api.delete(`/admin/coupons/${id}`).then(() => {});
