import api from "../../utils/axios";

export type CustomOrderStatus =
  | "Draft"
  | "Submitted"
  | "UnderReview"
  | "PendingCustomerInput"
  | "Quoted"
  | "QuoteAccepted"
  | "QuoteRejected"
  | "AdvancePaid"
  | "InProduction"
  | "ReadyForApproval"
  | "ApprovedByCustomer"
  | "Fulfilled"
  | "Cancelled";

export interface AdminCustomOrder {
  id: string;
  requestNumber: string;
  customerName: string;
  customerPhone: string;
  productType: string;
  description: string;
  metalPreference: string | null;
  purityPreference: string | null;
  gemstonePreferences: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  referenceImageUrls: string[];
  callbackDate: string | null;
  callbackTimeSlot: string | null;
  status: CustomOrderStatus;
  quoteAmount: number | null;
  adminNotes: string | null;
  createdAt: string;
}

export const getAdminCustomOrders = (params?: {
  status?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminCustomOrder[]; total: number }> =>
  api.get("/admin/custom-orders", { params }).then((r) => r.data);

export const getAdminCustomOrderById = (id: string): Promise<AdminCustomOrder> =>
  api.get(`/admin/custom-orders/${id}`).then((r) => r.data);

export const updateCustomOrderStatus = (
  id: string,
  status: CustomOrderStatus
): Promise<void> =>
  api.patch(`/admin/custom-orders/${id}/status`, { status }).then(() => {});

export const sendQuote = (
  id: string,
  quoteAmount: number,
  adminNotes?: string
): Promise<void> =>
  api.post(`/admin/custom-orders/${id}/quote`, { quoteAmount, adminNotes }).then(() => {});

export const updateAdminNotes = (
  id: string,
  adminNotes: string
): Promise<void> =>
  api.patch(`/admin/custom-orders/${id}/notes`, { adminNotes }).then(() => {});
