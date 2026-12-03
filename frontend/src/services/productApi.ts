import api from "../utils/axios";

// ─── Types returned by the backend ───────────────────────────────────────────

export type ProductListItem = {
  productId: string;
  name: string;
  category: string;
  primaryImageUrl: string;
  startingPrice: number;
};

export type ProductVariant = {
  variantId: string;
  metalName: string;
  purityName: string;
  weightInGrams: number;
  /** 0 = Direct, 1 = ConfirmBeforeOrder */
  purchaseIntent: 0 | 1;
  finalPrice: number;
};

export type ProductDetails = {
  productId: string;
  name: string;
  description: string;
  category: string;
  images: string[];
  variants: ProductVariant[];
};

// ─── API calls ────────────────────────────────────────────────────────────────

export const getProducts = async (): Promise<ProductListItem[]> => {
  const res = await api.get<ProductListItem[]>("/products");
  return res.data;
};

export const getProductDetails = async (
  productId: string
): Promise<ProductDetails> => {
  const res = await api.get<ProductDetails>(`/products/${productId}`);
  return res.data;
};
