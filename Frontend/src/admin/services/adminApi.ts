import api from "../../utils/axios";
import type { AdminOrderListItem, AdminOrderDetail, AdminOrderNote } from "../types/adminOrder";

// ─── Orders ───────────────────────────────────────────────────────────────────

export const getAdminOrders = async (): Promise<AdminOrderListItem[]> => {
  const res = await api.get<AdminOrderListItem[]>("/admin/orders");
  return res.data;
};

export const getAdminOrderDetail = async (orderId: string): Promise<AdminOrderDetail> => {
  const res = await api.get<AdminOrderDetail>(`/admin/orders/${orderId}`);
  return res.data;
};

// ─── Status transitions ───────────────────────────────────────────────────────

export const updateOrderStatus = async (
  orderId: string,
  newStatus: string
): Promise<void> => {
  await api.post(`/admin/orders/${orderId}/status`, { newStatus });
};

// ─── Cancel ───────────────────────────────────────────────────────────────────

export const cancelOrder = async (orderId: string): Promise<void> => {
  await api.post(`/admin/orders/${orderId}/cancel`);
};

// ─── Refund ───────────────────────────────────────────────────────────────────

export const refundOrder = async (
  orderId: string,
  reason: string,
  notes?: string
): Promise<void> => {
  await api.post(`/admin/orders/${orderId}/refund`, { reason, notes });
};

// ─── Notes ────────────────────────────────────────────────────────────────────

export const addAdminNote = async (
  orderId: string,
  note: string
): Promise<AdminOrderNote> => {
  const res = await api.post<AdminOrderNote>(`/admin/orders/${orderId}/notes`, { note });
  return res.data;
};
