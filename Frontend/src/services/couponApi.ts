import api from "../utils/axios";

export interface CouponResult {
  code: string;
  discountType: "Flat" | "Percentage";
  discountValue: number;
  discountAmount: number;        // actual rupee discount on current order
  applicableToAll: boolean;
  message: string;
}

export const applyCoupon = async (
  code: string,
  orderTotal: number
): Promise<CouponResult> => {
  const res = await api.post("/coupons/validate", { code, orderTotal });
  return res.data;
};
