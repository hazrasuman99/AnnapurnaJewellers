import api from "../../utils/axios";
import { Order } from "../types/order";
import { Address } from "../types/address";
import { FamilyProfile } from "../types/familyProfile";
import { Payment } from "../types/payment";

// -------- Orders --------

export const getOrders = async (): Promise<Order[]> => {
  const res = await api.get<Order[]>("/orders");
  return res.data;
};

// -------- Payments --------
// ⚠️ TEMP: until PaymentService is JWT-based
export const getPaymentsByUser = async (): Promise<Payment[]> => {
  const res = await api.get<Payment[]>("/payments");
  return res.data;
};

// -------- Addresses --------

export const getAddresses = async (): Promise<Address[]> => {
  const res = await api.get<Address[]>("/account/addresses");
  return res.data;
};

// -------- Family Profiles --------
export const getFamilyProfiles = async (): Promise<FamilyProfile[]> => {
  const res = await api.get<FamilyProfile[]>("/account/family");
  return res.data;
};
