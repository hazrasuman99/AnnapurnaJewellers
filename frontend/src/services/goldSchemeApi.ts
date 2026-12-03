import api from "../utils/axios";

export interface GoldSchemeInstalment {
  id: string;
  instalmentNumber: number;
  amount: number;
  dueDate: string;
  status: "Pending" | "Paid" | "Missed" | "Waived" | "Bonus";
  paidAt: string | null;
  paymentReference: string | null;
}

export interface GoldScheme {
  id: string;
  schemeNumber: string;
  monthlyAmount: number;
  durationMonths: number;
  bonusMonths: number;
  startDate: string;
  expectedEndDate: string;
  totalPaid: number;
  bonusAmount: number;
  redeemableAmount: number;
  status: "Active" | "Matured" | "Redeemed" | "Cancelled" | "Defaulted";
  instalments: GoldSchemeInstalment[];
  createdAt: string;
}

export const getMyGoldSchemes = (): Promise<GoldScheme[]> =>
  api.get("/gold-schemes").then((r) => r.data);

/** Alias used by GoldScheme.tsx */
export const getMySchemes = getMyGoldSchemes;

export const getGoldSchemeById = (id: string): Promise<GoldScheme> =>
  api.get(`/gold-schemes/${id}`).then((r) => r.data);

/** Alias used by GoldSchemeDetail.tsx */
export const getSchemeById = getGoldSchemeById;
