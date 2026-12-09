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
}

export interface CreateReturnPayload {
  items: ReturnItemRequest[];
  reason: string;
  details?: string;
  imageUrls?: string[];
}

export const submitReturnRequest = (orderId: string, payload: CreateReturnPayload) =>
  api.post(`/orders/${orderId}/returns`, payload).then((r) => r.data);
