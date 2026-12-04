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
): Promise<AdminProductDetail> =>
  api.patch(`/admin/products/${id}`, payload).then((r) => r.data);

export const updateVariantStock = (
  productId: string,
  variantId: string,
  stock: number
): Promise<void> =>
  api.patch(`/admin/products/${productId}/variants/${variantId}/stock`, { stock }).then(() => {});

export const updateVariantMakingCharge = (
  productId: string,
  variantId: string,
  payload: { makingChargeType: string; makingChargeValue: number }
): Promise<void> =>
  api.patch(`/admin/products/${productId}/variants/${variantId}/making-charge`, payload).then(() => {});

export const toggleProductActive = (id: string, isActive: boolean): Promise<void> =>
  api.patch(`/admin/products/${id}`, { isActive }).then(() => {});

export const getAdminCategories = (): Promise<{ id: string; name: string }[]> =>
  api.get("/admin/categories").then((r) => r.data);
