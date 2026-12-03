import api from "../utils/axios";

export interface WishlistItem {
  id: string;
  productId: string;
  variantId: string | null;
  productName: string;
  variantLabel: string;
  imageUrl: string;
  finalPrice: number;
  addedAt: string;
}

export const getWishlist = (): Promise<WishlistItem[]> =>
  api.get("/wishlist").then((r) => r.data);

export const addToWishlist = (productId: string, variantId?: string) =>
  api.post("/wishlist", { productId, variantId });

export const removeFromWishlist = (id: string) =>
  api.delete(`/wishlist/${id}`);
