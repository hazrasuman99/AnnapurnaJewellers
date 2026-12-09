import api from "../../utils/axios";

export interface AdminProduct {
  id: string;
  name: string;
  categoryName: string;
  categoryId: string;
  isActive: boolean;
  variantCount: number;
  primaryImageUrl: string | null;
  createdAt: string;
  hsnCode?: string;
}

export interface AdminProductDetail {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  hsnCode?: string;
  sacCode?: string;
  isActive: boolean;
  images: { id: string; url: string; isPrimary: boolean }[];
  variants: AdminVariant[];
}

export interface AdminVariant {
  id: string;
  metalId: string;
  metalName: string;
  purityId: string;
  purityName: string;
  grossWeight: number;
  netWeight: number;
  wastagePercent: number;
  makingChargeType: string;
  makingChargeValue: number;
  stockQuantity: number;
  isActive: boolean;
  hallmarkNumber?: string;
  purchaseIntent: number;
  finalPrice: number;
  diamondCount: number;
  diamondCarats: number;
  gemstoneCount: number;
}

export const getAdminProducts = (params?: {
  search?: string;
  categoryId?: string;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}): Promise<{ items: AdminProduct[]; total: number }> =>
  api.get("/admin/products", { params }).then((r) => r.data);

export const getAdminProductDetail = (id: string): Promise<AdminProductDetail> =>
  api.get(`/admin/products/${id}`).then((r) => r.data);

export const updateProduct = (
  id: string,
  payload: Partial<{ name: string; description: string; categoryId: string; hsnCode: string; sacCode: string; isActive: boolean }>
): Promise<void> =>
  api.patch(`/admin/products/${id}`, payload).then(() => {});

export const updateVariantStock = (
  productId: string,
  variantId: string,
  stock: number
): Promise<void> =>
  api.put(`/admin/variants/${variantId}/stock`, { stockQuantity: stock }).then(() => {});

export const updateVariantMakingCharge = (
  productId: string,
  variantId: string,
  payload: { makingChargeType: string; makingChargeValue: number }
): Promise<void> =>
  api
    .patch(`/admin/products/${productId}/variants/${variantId}/making-charge`, {
      defaultMakingChargeType: payload.makingChargeType,
      defaultMakingChargeValue: payload.makingChargeValue,
    })
    .then(() => {});

export const toggleProductActive = (id: string, isActive: boolean): Promise<void> =>
  api.patch(`/admin/products/${id}`, { isActive }).then(() => {});

export const getAdminCategories = (): Promise<{ id: string; name: string }[]> =>
  api.get("/admin/categories").then((r) => r.data);

/* ── Variants: add / edit / delete ───────────────────────────────────────── */

export interface VariantInput {
  metalPurityId: string;
  weightInGrams: number;
  wastagePercentage: number;
  makingChargePerGram: number;
  /** 0 = buy directly, 1 = we confirm with the customer before processing */
  purchaseIntent: 0 | 1;
}

export const getMetals = (): Promise<{ id: string; name: string }[]> =>
  api.get("/master/metals").then((r) => r.data ?? []);

export const getPurities = (metalId: string): Promise<{ id: string; name: string }[]> =>
  api.get(`/master/metals/${metalId}/purities`).then((r) => r.data ?? []);

/** copyStonesFromVariantId: give the new variant the same diamonds and gemstones as that one. */
export const addVariant = (productId: string, v: VariantInput & { copyStonesFromVariantId?: string }): Promise<{ id: string; finalPrice: number }> =>
  api.post(`/products/${productId}/variants`, v).then((r) => r.data);

export const updateVariant = (productId: string, variantId: string, v: Partial<VariantInput>): Promise<{ id: string; finalPrice: number }> =>
  api.patch(`/admin/products/${productId}/variants/${variantId}`, v).then((r) => r.data);

export const deleteVariant = (productId: string, variantId: string): Promise<void> =>
  api.delete(`/admin/products/${productId}/variants/${variantId}`).then(() => {});

/** The server's message for a failed request, if it sent one. */
export const errorText = (e: unknown, fallback: string): string => {
  const d = (e as { response?: { data?: unknown } }).response?.data;
  if (typeof d === "string" && d) return d;
  if (d && typeof d === "object" && "error" in d && typeof (d as { error: unknown }).error === "string") return (d as { error: string }).error;
  return fallback;
};
