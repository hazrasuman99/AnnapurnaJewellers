import api from "../../utils/axios";

export interface WaTemplate {
  id: string;
  name: string;
  category: string;
  language: string;
  bodyText: string;
  variables: string[];
  isActive: boolean;
}

export interface NotificationLog {
  id: string;
  channel: "WhatsApp" | "SMS" | "Email" | "Push";
  recipientPhone: string;
  recipientName: string;
  templateName: string;
  status: "Sent" | "Delivered" | "Failed" | "Pending";
  sentAt: string;
  deliveredAt: string | null;
  errorMessage: string | null;
}

export const getWaTemplates = (): Promise<WaTemplate[]> =>
  api.get("/admin/notifications/templates").then((r) => r.data);

export interface WhatsAppStats {
  totalSent: number;
  totalDelivered: number;
  totalFailed: number;
  deliveryRate: number;
}

export const getWhatsAppStats = (): Promise<WhatsAppStats> =>
  api.get("/admin/notifications/whatsapp-stats").then((r) => r.data);

export const sendManualMessage = (payload: {
  phone: string;
  templateId: string;
  variables: Record<string, string>;
}): Promise<{ messageId: string }> =>
  api.post("/admin/notifications/send", payload).then((r) => r.data);

export const getNotificationLogs = (params?: {
  channel?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<{ items: NotificationLog[]; total: number }> =>
  api.get("/admin/notifications/logs", { params }).then((r) => r.data);
