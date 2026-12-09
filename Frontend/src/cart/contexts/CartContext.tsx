import { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from "react";
import { CartItem } from "../types/cart";
import { useAuth } from "../../contexts/AuthContext";
import api from "../../utils/axios";

/**
 * The bag belongs to the signed-in account and lives on the server (Cart Service), so it follows the
 * shopper to any device and nobody else on a shared phone ever sees it. Signed out, there is no bag.
 *
 * Items keep the shape checkout already uses (id = product variant, price = unit price incl. GST).
 * Prices come from the server, which re-prices from today's rate every 15 minutes.
 */

/** One bag line as Cart Service sends it. */
interface ServerCartItem {
  cartItemId: string;
  productVariantId: string;
  productName: string;
  purityName: string;
  imageUrl: string | null;
  quantity: number;
  lockedPrice: number;
  metalName: string | null;
  purity: string | null;
  weightInGrams: number | null;
  purchaseIntent: number | null;
  unitGstMetal: number;
  unitGstMaking: number;
}
interface ServerCart { items: ServerCartItem[] }

const toItem = (s: ServerCartItem): CartItem & { cartItemId: string } => ({
  id: s.productVariantId,
  cartItemId: s.cartItemId,
  name: s.metalName && s.purity ? `${s.productName} (${s.metalName} · ${s.purity})` : s.productName,
  price: s.lockedPrice,
  quantity: s.quantity,
  imageUrl: s.imageUrl ?? "",
  gst: { metal: s.unitGstMetal, making: s.unitGstMaking },
  meta: {
    metal: s.metalName ?? "",
    purity: s.purity ?? "",
    weight: s.weightInGrams ?? 0,
    purchaseIntent: s.purchaseIntent ?? 0,
  },
});

/** Earlier builds kept each account's bag on the device; it is moved to the server once. */
const legacyKey = (userId: string) => `annapurna_cart:${userId}`;
try { localStorage.removeItem("annapurna_cart"); } catch { /* ignore */ }

type BagItem = CartItem & { cartItemId?: string };

type CartContextType = {
  items: CartItem[];
  /** Adds the item; returns false (and opens sign-in) when nobody is signed in. */
  addItem: (item: CartItem) => boolean;
  removeItem: (variantId: string) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  hasConfirmBeforeOrderItem: boolean;
  /** True until the signed-in shopper's bag has loaded from the server. */
  loading: boolean;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated, user } = useAuth();
  const userId = isAuthenticated ? user?.id || undefined : undefined;

  const [bag, setBag] = useState<{ owner?: string; items: BagItem[] }>({ items: [] });
  const [loading, setLoading] = useState(false);
  const owner = useRef(userId);
  owner.current = userId;

  /** Replace the bag with the server's copy, unless someone else has signed in meanwhile. */
  const apply = useCallback((forUser: string, cart: ServerCart) => {
    if (owner.current === forUser) setBag({ owner: forUser, items: cart.items.map(toItem) });
  }, []);

  const reload = useCallback(async (forUser: string) => {
    try {
      apply(forUser, (await api.get<ServerCart>("/cart")).data);
    } catch {
      /* keep what is shown; the next action retries */
    }
  }, [apply]);

  // Load the bag whenever a different person signs in; empty it on sign-out
  useEffect(() => {
    setBag({ owner: userId, items: [] });
    if (!userId) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      // One-time move of a bag saved on this device into the account
      try {
        const raw = localStorage.getItem(legacyKey(userId));
        const old: CartItem[] = raw ? JSON.parse(raw) : [];
        const left: CartItem[] = [];
        for (const i of Array.isArray(old) ? old : []) {
          try {
            await api.post("/cart/items", { productVariantId: i.id, quantity: i.quantity });
          } catch {
            left.push(i); // keep it on the device and try again next time
          }
        }
        if (left.length) localStorage.setItem(legacyKey(userId), JSON.stringify(left));
        else localStorage.removeItem(legacyKey(userId));
      } catch { /* ignore */ }
      if (!cancelled) await reload(userId);
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [userId, reload]);

  // Coming back to the tab (maybe after shopping on another device): refresh
  useEffect(() => {
    if (!userId) return;
    const onFocus = () => { if (document.visibilityState === "visible") void reload(userId); };
    document.addEventListener("visibilitychange", onFocus);
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, [userId, reload]);

  const items = bag.owner === userId ? bag.items : [];

  const addItem = (item: CartItem): boolean => {
    // The bag is for signed-in shoppers only
    if (!userId) {
      window.dispatchEvent(new Event("aj:login-required"));
      return false;
    }
    // Show it straight away, then take the server's priced copy
    setBag((b) => {
      if (b.owner !== userId) return b;
      const existing = b.items.find((i) => i.id === item.id);
      return {
        owner: b.owner,
        items: existing
          ? b.items.map((i) => (i.id === item.id ? { ...i, quantity: i.quantity + item.quantity } : i))
          : [...b.items, item],
      };
    });
    const forUser = userId;
    api
      .post<ServerCart>("/cart/items", { productVariantId: item.id, quantity: item.quantity })
      .then((r) => apply(forUser, r.data))
      .catch(() => reload(forUser));
    return true;
  };

  const lineFor = (variantId: string) => items.find((i) => i.id === variantId)?.cartItemId;

  const updateQuantity = (variantId: string, quantity: number) => {
    if (!userId) return;
    const lineId = lineFor(variantId);
    setBag((b) => ({
      owner: b.owner,
      items: quantity <= 0 ? b.items.filter((i) => i.id !== variantId) : b.items.map((i) => (i.id === variantId ? { ...i, quantity } : i)),
    }));
    const forUser = userId;
    if (!lineId) { void reload(forUser); return; }
    api
      .put<ServerCart>(`/cart/items/${lineId}`, { quantity: Math.max(0, quantity) })
      .then((r) => apply(forUser, r.data))
      .catch(() => reload(forUser));
  };

  const removeItem = (variantId: string) => updateQuantity(variantId, 0);

  const clearCart = () => {
    setBag((b) => ({ owner: b.owner, items: [] }));
    if (userId) api.delete("/cart").catch(() => {});
  };

  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  const hasConfirmBeforeOrderItem = items.some(
    (item) => item.meta?.purchaseIntent === 1
  );

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalItems,
        hasConfirmBeforeOrderItem,
        loading,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
};
