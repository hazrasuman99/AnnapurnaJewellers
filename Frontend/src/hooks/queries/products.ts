import { useQuery } from "@tanstack/react-query";
import { qk } from "../../api/queryClient";
import { getProductDetails, getProducts, getRecommendations } from "../../services/productApi";

/** Shop catalogue (all shop-visible products). Cached across screens. */
export function useProducts() {
  return useQuery({ queryKey: qk.products, queryFn: getProducts });
}

export function useProduct(productId: string | undefined) {
  return useQuery({
    queryKey: qk.product(productId ?? ""),
    queryFn: () => getProductDetails(productId!),
    enabled: !!productId,
  });
}

export function useRecommendations(productId: string | undefined) {
  return useQuery({
    queryKey: qk.recommendations(productId ?? ""),
    queryFn: () => getRecommendations(productId!),
    enabled: !!productId,
  });
}
