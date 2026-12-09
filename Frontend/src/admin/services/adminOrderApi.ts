import api from "../../utils/axios";

export type AdminOrderStatus =
  | "Pending"
  | "PaymentPending"
  | "Confirmed"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Refunded"
  | "ReturnRequested"
  | "Returned";

export interface AdminOrderListItem {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  status: AdminOrderStatus;
  totalAmount: number;
  paymentMethod: string;
  isCodConfirmed: boolean | null;
  awbCode: string | null;
  shippingProvider: string | null;
  itemCount: number;
  createdAt: string;
}

export interface AdminOrderDetail {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  status: AdminOrderStatus;
  totalAmount: number;
  discountAmount: number;
  gstAmount: number;
  paymentMethod: string;
  isCodConfirmed: boolean | null;
  awbCode: string | null;
  shippingProvider: string | null;
  estimatedDelivery: string | null;
  shippingAddress: {
    line1: string; line2?: string; city: string; state: string; pincode: string;
  };
  items: {
    id: string;
    productName: string;
    variantDescription: string;
    imageUrl: string | null;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
  notes: { id: string; note: string; createdAt: string; createdBy: string }[];
  returns: {
    id: string;
    status: string;
    reason: string;
    requestedAt: string;
  }[];
}

export const getAdminOrdersFiltered = (params?: {
  search?: string;
  status?: string;
  paymentMethod?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminOrderListItem[]; total: number }> =>
  api.get("/admin/orders", { params }).then((r) => r.data);

export const getAdminOrderById = (id: string): Promise<AdminOrderDetail> =>
  api.get(`/admin/orders/${id}`).then((r) => r.data);

export const updateOrderStatus = (id: string, newStatus: string): Promise<void> =>
  api.post(`/admin/orders/${id}/status`, { newStatus }).then(() => {});

export const assignShipment = (
  id: string,
  payload: {
    courierName: string;
    trackingId: string;
    trackingUrl?: string;
    estimatedDeliveryDate?: string;
  }
): Promise<void> =>
  api.put(`/admin/orders/${id}/shipping`, payload).then(() => {});

export const confirmCod = (id: string): Promise<void> =>
  api.post(`/admin/orders/${id}/confirm-cod`).then(() => {});

export const bulkUpdateStatus = (
  orderIds: string[],
  newStatus: string
): Promise<void> =>
  api.post("/admin/orders/bulk-status", { orderIds, newStatus }).then(() => {});

export const addAdminNote = (id: string, note: string): Promise<void> =>
  api.post(`/admin/orders/${id}/notes`, { note }).then(() => {});
