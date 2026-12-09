import api from "../utils/axios";

// ─── Types returned by the backend ───────────────────────────────────────────

export type ProductListItem = {
  productId: string;
  name: string;
  category: string;
  primaryImageUrl: string;
  startingPrice: number;
  /** Distinct metals across variants, e.g. ["Gold"] */
  metals?: string[];
  hasDiamond?: boolean;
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
): Promise<{ finalPrice: number }> => {
  // The server has no /price endpoint; today's price comes from the breakdown.
  const res = await api.get<{ finalPrice: number }>(`/products/${productId}/price-breakdown?variantId=${variantId}`);
  return { finalPrice: res.data.finalPrice };
};

export type PriceBreakdown = {
  gstMetal: number;   // 3% on metal + wastage
  gstMaking: number;  // 5% on making charges
  totalGst: number;
  finalPrice: number;
};

/** PRD MOD-13: itemised price breakdown (incl. GST split) for one variant. */
export const getPriceBreakdown = async (
  productId: string,
  variantId: string
): Promise<PriceBreakdown> => {
  const res = await api.get<PriceBreakdown>(
    `/products/${productId}/price-breakdown?variantId=${variantId}`
  );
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

/** "You may also like": same category first, then closest in price. */
export const getRecommendations = async (productId: string, limit = 8): Promise<ProductListItem[]> => {
  const res = await api.get<ProductListItem[]>(`/products/${productId}/recommendations`, { params: { limit } });
  return res.data;
};
