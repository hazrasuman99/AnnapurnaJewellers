import api from "../utils/axios";
import { getLivePrice } from "./productApi";

export interface WishlistItem {
  id: string;
  productId: string;
  variantId: string | null;
  productName: string;
  variantLabel: string | null;
  imageUrl: string | null;
  /** today's live price; null when it could not be worked out */
  finalPrice: number | null;
  inStock: boolean | null;
  addedAt: string;
}

/** What a product page knows when it saves an item. */
export interface WishlistAdd {
  productId: string;
  variantId?: string;
  productName: string;
  imageUrl?: string | null;
}

/** Shape the server sends (it has no price; that comes from the live-price endpoint). */
interface WishlistRow {
  id: string;
  productId: string;
  variantId: string | null;
  productName: string;
  variantLabel: string | null;
  primaryImage: string | null;
  inStock: boolean | null;
  addedAt: string;
}

/* ── Guest wishlist: kept on this device until the shopper signs in ───────── */

const GUEST_KEY = "aj_wishlist_guest";
export const WISHLIST_CHANGED_EVENT = "aj:wishlist-changed";

function readGuest(): WishlistItem[] {
  try {
    const raw = JSON.parse(localStorage.getItem(GUEST_KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeGuest(items: WishlistItem[]) {
  try {
    if (items.length) localStorage.setItem(GUEST_KEY, JSON.stringify(items));
    else localStorage.removeItem(GUEST_KEY);
  } catch {
    /* storage blocked: the list just won't survive a reload */
  }
  window.dispatchEvent(new Event(WISHLIST_CHANGED_EVENT));
}

const guestId = (productId: string, variantId?: string | null) => `local:${productId}:${variantId ?? ""}`;

/* ── One API for both: signed in → server, guest → this device ────────────── */

export const getWishlist = async (signedIn: boolean): Promise<WishlistItem[]> => {
  if (!signedIn) return readGuest();
  const rows: WishlistRow[] = (await api.get("/wishlist")).data;
  return rows.map(({ primaryImage, ...r }) => ({ ...r, imageUrl: primaryImage, finalPrice: null }));
};

/** The wishlist with today's prices filled in (one live-price call per item). */
export const getWishlistWithPrices = async (signedIn: boolean): Promise<WishlistItem[]> => {
  const items = await getWishlist(signedIn);
  return Promise.all(
    items.map(async (i) => {
      if (!i.variantId) return i;
      try {
        return { ...i, finalPrice: (await getLivePrice(i.productId, i.variantId)).finalPrice };
      } catch {
        return i;
      }
    }),
  );
};

/** Saves an item and returns its wishlist id. */
export const addToWishlist = async (signedIn: boolean, item: WishlistAdd): Promise<string | null> => {
  if (!signedIn) {
    const id = guestId(item.productId, item.variantId);
    const list = readGuest().filter((i) => i.id !== id);
    writeGuest([
      {
        id,
        productId: item.productId,
        variantId: item.variantId ?? null,
        productName: item.productName,
        variantLabel: null,
        imageUrl: item.imageUrl ?? null,
        finalPrice: null,
        inStock: null,
        addedAt: new Date().toISOString(),
      },
      ...list,
    ]);
    return id;
  }
  const res = await api.post<{ id: string }>("/wishlist", { productId: item.productId, variantId: item.variantId });
  window.dispatchEvent(new Event(WISHLIST_CHANGED_EVENT));
  return res.data?.id ?? null;
};

export const removeFromWishlist = async (signedIn: boolean, id: string): Promise<void> => {
  if (!signedIn || id.startsWith("local:")) {
    writeGuest(readGuest().filter((i) => i.id !== id));
    return;
  }
  await api.delete(`/wishlist/${id}`);
  window.dispatchEvent(new Event(WISHLIST_CHANGED_EVENT));
};

/**
 * After sign-in: copy what the guest saved on this device into their account.
 * The server skips items already there, so existing wishlist items stay as they are.
 * Items that fail to copy stay on the device for the next try.
 */
export const mergeGuestWishlist = async (): Promise<number> => {
  const guest = readGuest();
  if (!guest.length) return 0;
  const left: WishlistItem[] = [];
  let added = 0;
  for (const i of guest) {
    try {
      await api.post("/wishlist", { productId: i.productId, variantId: i.variantId ?? undefined });
      added++;
    } catch {
      left.push(i);
    }
  }
  writeGuest(left);
  return added;
};
