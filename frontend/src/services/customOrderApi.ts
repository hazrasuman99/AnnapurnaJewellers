import api from "../utils/axios";

export interface CustomOrder {
  id: string;
  requestNumber: string;
  productType: string;
  description: string;
  metalPreference: string;
  purityPreference: string;
  gemstonePreferences: string[];
  budgetMin: number;
  budgetMax: number;
  referenceImageUrls: string[];
  callbackDate: string | null;
  callbackTimeSlot: string | null;
  status:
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
  quoteAmount: number | null;
  adminNotes: string | null;
  createdAt: string;
}

export interface CreateCustomOrderPayload {
  productType: string;
  description: string;
  metalPreference?: string;
  purityPreference?: string;
  gemstonePreferences?: string;
  budgetMin?: number;
  budgetMax?: number;
  referenceImageUrls?: string[];
  callbackDate?: string;
  callbackTimeSlot?: string;
}

export const submitCustomOrder = (payload: CreateCustomOrderPayload): Promise<CustomOrder> =>
  api.post("/custom-orders", payload).then((r) => r.data);

export const getMyCustomOrders = (): Promise<CustomOrder[]> =>
  api.get("/custom-orders").then((r) => r.data);

export const getCustomOrderById = (id: string): Promise<CustomOrder> =>
  api.get(`/custom-orders/${id}`).then((r) => r.data);
