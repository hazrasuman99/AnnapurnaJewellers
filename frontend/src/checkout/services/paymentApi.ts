import api from "../../utils/axios";
import { OnlinePaymentMethod } from "../../account/types/payment";

export type CreatePaymentOrderResponse = {
  orderId: string;
  razorpayKey: string;
  amount: number;
  currency: string;
};

export const createPaymentOrder = async (
  amount: number,
  method: OnlinePaymentMethod
) => {
  const { data } = await api.post<CreatePaymentOrderResponse>(
    "/payments/create-order",
    {
      amount,
      method,
    }
  );

  return data;
};

export const verifyPayment = async (payload: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  paymentMethod: string;
  orderId: string;
}) => {
  return api.post("/payments/verify", payload);
};
