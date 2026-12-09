import axios from "../../utils/axios";
import { OnlinePaymentMethod } from "../../account/types/payment";

export type InitiatePaymentRequest = {
  orderId: string;
  amount: number;
  method: OnlinePaymentMethod;
  provider?: string; // 👈 OPTIONAL
};

export const validatePrice = async (payload: {
  items: { productId: string; quantity: number; clientUnitPrice: number }[];
}) => {
  try {
    const res = await axios.post("/orders/validate-price", payload);
    return res.data;
  } catch (err: any) {
    // 🔥 VERY IMPORTANT: forward backend error
    if (err.response?.data) {
      throw err.response.data;
    }
    throw err;
  }
};

export const placeOrder = async (payload: {
  shippingAddressId: string;
  billingAddressId?: string;
  paymentMethod?: string;
  items: { productId: string; quantity: number; clientUnitPrice: number }[];
}) => {
  try {
    const res = await axios.post("/orders", payload);
    return res.data;
  } catch (err: any) {
    if (err.response?.data) {
      throw err.response.data;
    }
    throw err;
  }
};

export const initiatePayment = async (payload: InitiatePaymentRequest) => {
  const res = await axios.post("/payments/initiate", {
    ...payload,
    currency: "INR",
  });
  return res.data;
};

export const downloadInvoice = async (orderId: string) => {
  const res = await axios.get(`/orders/${orderId}/invoice`, {
    responseType: "blob", // 🔥 IMPORTANT
  });

  return res.data;
};

