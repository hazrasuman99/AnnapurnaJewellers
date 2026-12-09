import { matchPath } from "react-router-dom";

/**
 * Screen metadata for the mobile app shell: title in the top bar, whether a back arrow
 * shows, which bottom tab is active, and whether the bottom bar is hidden.
 * Routes themselves are declared in routes/index.tsx; add a matching entry here for any new screen.
 */
export type TabKey = "home" | "shop" | "wishlist" | "cart" | "account";

export interface ScreenMeta {
  path: string;
  title?: string;
  /** Inner screens show a back arrow instead of the logo. */
  back?: boolean;
  tab?: TabKey;
  /** Hide the bottom tab bar (checkout, focused flows, admin). */
  hideTabs?: boolean;
  /** Hide the whole mobile shell (admin has its own). */
  noShell?: boolean;
}

// Most specific paths first.
export const SCREENS: ScreenMeta[] = [
  { path: "/", tab: "home" },
  { path: "/products", title: "Shop", tab: "shop" },
  { path: "/products/:productId/write-review", title: "Write a review", back: true, hideTabs: true },
  { path: "/products/:productId", back: true, tab: "shop" },
  { path: "/search", title: "Search", back: true, hideTabs: true },
  { path: "/cart", title: "Bag", tab: "cart" },
  { path: "/wishlist", title: "Wishlist", tab: "wishlist" },
  { path: "/checkout", title: "Checkout", back: true, hideTabs: true },
  { path: "/checkout/success", title: "Order placed", hideTabs: true },
  { path: "/checkout/failure", title: "Payment failed", hideTabs: true },
  { path: "/account", title: "Account", tab: "account" },
  { path: "/account/wishlist", title: "Wishlist", tab: "wishlist" },
  { path: "/account/orders", title: "My orders", back: true, tab: "account" },
  { path: "/account/orders/:orderId", title: "Order details", back: true, tab: "account" },
  { path: "/account/orders/:orderId/return", title: "Return request", back: true, hideTabs: true },
  { path: "/account/addresses", title: "Addresses", back: true, tab: "account" },
  { path: "/account/family", title: "Family profiles", back: true, tab: "account" },
  { path: "/account/payments", title: "Payments", back: true, tab: "account" },
  { path: "/account/settings", title: "Settings", back: true, tab: "account" },
  { path: "/account/gold-scheme", title: "Gold savings scheme", back: true, tab: "account" },
  { path: "/account/gold-scheme/:schemeId", title: "Scheme details", back: true, tab: "account" },
  { path: "/account/custom-orders", title: "Custom jewellery", back: true, tab: "account" },
  { path: "/account/custom-orders/new", title: "New custom order", back: true, hideTabs: true },
  { path: "/account/custom-orders/:id", title: "Custom order", back: true, tab: "account" },
  { path: "/account/reviews/write/:productId", title: "Write a review", back: true, hideTabs: true },
  { path: "/account/*", title: "Account", back: true, tab: "account" },
  { path: "/about", title: "About us", back: true },
  { path: "/contact", title: "Contact", back: true },
  { path: "/privacy", title: "Privacy Policy", back: true },
  { path: "/terms", title: "Terms & Conditions", back: true },
  { path: "/refund", title: "Return & Exchange", back: true },
  { path: "/verify-email", title: "Verify email", hideTabs: true },
  { path: "/reset-password", title: "Reset password", hideTabs: true },
  { path: "/dev/*", title: "Dev", back: true },
  { path: "/admin/*", noShell: true },
  { path: "/admin", noShell: true },
];

export function screenFor(pathname: string): ScreenMeta {
  return SCREENS.find((s) => matchPath({ path: s.path, end: true }, pathname)) ?? { path: pathname, back: true };
}
