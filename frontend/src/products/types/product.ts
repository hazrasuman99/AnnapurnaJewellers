// Re-export from the canonical service file so components can import from either place
export type {
  ProductListItem,
  ProductVariant,
  ProductDetails,
} from "../../services/productApi";

// Legacy alias kept for any component that still imports `Product`
export type Product = import("../../services/productApi").ProductListItem;
