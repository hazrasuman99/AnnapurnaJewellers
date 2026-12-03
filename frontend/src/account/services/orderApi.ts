import api from "../../utils/axios";

export type OrderListItem = {
  orderId: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
};

export type OrderDetailsResponse = {
  orderId: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  items: {
    productName: string;
    quantity: number;
    itemTotal: number;
  }[];
  shippingAddress: {
    fullName: string;
    addressLine1: string;
    city: string;
    pincode: string;
  };
};

export const getMyOrders = async () => {
  const res = await api.get<OrderListItem[]>("/orders");
  return res.data;
};

export const getOrderDetails = async (orderId: string) => {
  const res = await api.get<OrderDetailsResponse>(
    `/orders/${orderId}`
  );
  return res.data;
};
