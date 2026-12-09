import { QueryClient } from "@tanstack/react-query";

/** One cache for all server data. Lists stay fresh for 1 minute; back-navigation is instant. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/** Cache keys in one place, so invalidation always matches. */
export const qk = {
  products: ["products"] as const,
  product: (id: string) => ["product", id] as const,
  recommendations: (id: string) => ["product", id, "recommendations"] as const,
  suggest: (q: string) => ["products", "suggest", q] as const,
  wishlist: ["wishlist"] as const,
  siteExperience: ["site", "experience"] as const,
};
