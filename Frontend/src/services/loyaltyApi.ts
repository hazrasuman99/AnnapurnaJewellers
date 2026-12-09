import api from "../utils/axios";

export interface LoyaltyPoints {
  availablePoints: number;
  pointsValue: number;         // ₹ value of availablePoints
  maxRedeemablePoints: number; // backend cap per order
  maxRedeemableValue: number;  // ₹ cap
}

export const getLoyaltyPoints = async (): Promise<LoyaltyPoints> => {
  const res = await api.get("/loyalty/balance");
  return res.data;
};
