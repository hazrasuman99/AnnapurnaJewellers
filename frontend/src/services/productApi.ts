import api from "../utils/axios";

// ─── Types returned by the backend ───────────────────────────────────────────

export type ProductListItem = {
  productId: string;
  name: string;
  category: string;
  primaryImageUrl: string;
  startingPrice: number;
};

export type VariantDiamond = {
  id: string;
  shape: string;
  caratWeight: number;
  cut: string;
  colour: string;
  clarity: string;
  certificateNumber?: string;
  pieces: number;
};

export type VariantGemstone = {
  id: string;
  stoneType: string;
  caratWeight: number;
  colour: string;
  quality: string;
  pieces: number;
};

export type ProductVariant = {
  variantId: string;
  metalName: string;
  purityName: string;
  weightInGrams: number;
  /** 0 = Direct, 1 = ConfirmBeforeOrder */
  purchaseIntent: 0 | 1;
  finalPrice: number;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  isMadeToOrder: boolean;
  isHallmarked: boolean;
  huid?: string;
  sku?: string;
  diamonds: VariantDiamond[];
  gemstones: VariantGemstone[];
};

export type ProductDetails = {
  productId: string;
  name: string;
  description: string;
  category: string;
  images: string[];
  variants: ProductVariant[];
  ratingAverage: number;
  reviewCount: number;
};

export const getLivePrice = async (
  productId: string,
  variantId: string
): Promise<{ finalPrice: number; breakdown: Record<string, number> }> => {
  const res = await api.get(`/products/${productId}/price?variantId=${variantId}`);
  return res.data;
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
