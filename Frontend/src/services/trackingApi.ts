import api from "../utils/axios";

export interface TrackingEvent {
  status: string;
  location: string | null;
  description: string | null;
  occurredAt: string;
}

export interface ShipmentTracking {
  awbCode: string | null;
  providerName: string | null;
  currentStatus: string;
  estimatedDelivery: string | null;
  trackingUrl: string | null;
  events: TrackingEvent[];
}

export const getOrderTracking = (orderId: string): Promise<ShipmentTracking> =>
  api.get(`/orders/${orderId}/tracking`).then((r) => r.data);

export interface ReturnItemRequest {
  productId: string;
  quantity: number;
  name?: string;
}

export interface CreateReturnPayload {
  items: ReturnItemRequest[];
  reason: string;
  details?: string;
  imageUrls?: string[];
}

/** The server takes one return per order with a free-text reason, so the chosen items and details go into it. */
export const submitReturnRequest = (orderId: string, payload: CreateReturnPayload) => {
  const lines = [payload.reason];
  if (payload.items.length) lines.push("Items: " + payload.items.map((i) => `${i.name ?? i.productId} ×${i.quantity}`).join(", "));
  if (payload.details) lines.push(payload.details);
  return api.post(`/orders/${orderId}/return`, { reason: lines.join("\n") }).then((r) => r.data);
};
