import api from "../../utils/axios";

export interface AdminGoldScheme {
  id: string;
  schemeNumber: string;
  customerName: string;
  customerPhone: string;
  planName: string;
  monthlyAmount: number;
  durationMonths: number;
  paidInstalmentsCount: number;
  totalPaid: number;
  targetAmount: number;
  bonusAmount: number;
  status: "Active" | "Matured" | "Redeemed" | "Cancelled";
  startDate: string;
  maturityDate: string;
}

export interface AdminSchemeInstalment {
  id: string;
  instalmentNumber: number;
  dueDate: string;
  amount: number;
  paidAt: string | null;
  paymentRef: string | null;
}

export const getAdminGoldSchemes = (params?: {
  search?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminGoldScheme[]; total: number }> =>
  api.get("/admin/gold-schemes", { params }).then((r) => r.data);

export const getAdminSchemeById = (id: string): Promise<AdminGoldScheme & { instalments: AdminSchemeInstalment[] }> =>
  api.get(`/admin/gold-schemes/${id}`).then((r) => r.data);

export const markInstalmentPaid = (
  schemeId: string,
  instalmentId: string,
  paymentRef?: string
): Promise<void> =>
  api.post(`/admin/gold-schemes/${schemeId}/instalments/${instalmentId}/pay`, { paymentReference: paymentRef }).then(() => {});

export const matureScheme = (id: string): Promise<void> =>
  api.post(`/admin/gold-schemes/${id}/mature`).then(() => {});

export const redeemScheme = (id: string, notes?: string): Promise<void> =>
  api.post(`/admin/gold-schemes/${id}/redeem`, { notes }).then(() => {});

export const cancelScheme = (id: string, reason: string): Promise<void> =>
  api.post(`/admin/gold-schemes/${id}/cancel`, { reason }).then(() => {});

/** Enrol an existing customer (found by mobile number) in a gold savings scheme. */
export const enrolCustomer = async (payload: {
  customerPhone: string;
  planName: string;
  monthlyAmount: number;
  durationMonths: number;
  startDate: string;
}): Promise<AdminGoldScheme> => {
  const { data: customer } = await api.get<{ id: string; fullName: string; email: string | null; phoneNumber: string }>(
    "/admin/dashboard/users/lookup",
    { params: { phone: payload.customerPhone } },
  );
  const { data } = await api.post<AdminGoldScheme>("/admin/gold-schemes", {
    userId: customer.id,
    customerName: customer.fullName,
    customerEmail: customer.email ?? "",
    customerPhone: customer.phoneNumber,
    monthlyAmount: payload.monthlyAmount,
    durationMonths: payload.durationMonths,
    startDate: payload.startDate ? new Date(payload.startDate).toISOString() : undefined,
  });
  return data;
};
