// UI-level method (what user selects)
export type CheckoutPaymentMethod =
  | "UPI"
  | "Card"
  | "NetBanking"
  | "COD";

// API-level method (what payment service accepts)
export type OnlinePaymentMethod =
  | "UPI"
  | "Card"
  | "NetBanking";
