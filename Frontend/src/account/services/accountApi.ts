import api from "../../utils/axios";
import { Order } from "../types/order";
import { Address, AddressInput } from "../types/address";
import { FamilyProfile } from "../types/familyProfile";

// -------- Orders --------

export const getOrders = async (): Promise<Order[]> => {
  const res = await api.get<Order[]>("/orders");
  return res.data;
};

export const getOrderById = async (orderId: string): Promise<Order> => {
  const res = await api.get<Order>(`/orders/${orderId}`);
  return res.data;
};

// -------- Addresses --------

export const getAddresses = async (): Promise<Address[]> => {
  const res = await api.get<Address[]>("/account/addresses");
  return res.data;
};

export const addAddress = async (input: AddressInput): Promise<Address> => {
  const res = await api.post<Address>("/account/addresses", input);
  return res.data;
};

export const updateAddress = async (
  id: string,
  input: AddressInput
): Promise<Address> => {
  const res = await api.put<Address>(`/account/addresses/${id}`, input);
  return res.data;
};

export const deleteAddress = async (id: string): Promise<void> => {
  await api.delete(`/account/addresses/${id}`);
};

// -------- Family Profiles --------

export const getFamilyProfiles = async (): Promise<FamilyProfile[]> => {
  const res = await api.get<FamilyProfile[]>("/account/family");
  return res.data;
};
