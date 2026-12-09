import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getWishlistWithPrices,
  removeFromWishlist,
  WISHLIST_CHANGED_EVENT,
  type WishlistItem,
} from "../../services/wishlistApi";
import { useCart } from "../../cart/contexts/CartContext";
import { useAuth } from "../../contexts/AuthContext";

export default function Wishlist() {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();

  const load = useCallback(() => {
    getWishlistWithPrices(isAuthenticated)
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  // Reload on sign-in/out and whenever the list changes (e.g. the guest list merging into the account)
  useEffect(() => {
    load();
    window.addEventListener(WISHLIST_CHANGED_EVENT, load);
    return () => window.removeEventListener(WISHLIST_CHANGED_EVENT, load);
  }, [load]);

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    try {
      await removeFromWishlist(isAuthenticated, id);
      setItems((prev) => prev.filter((i) => i.id !== id));
    } catch {
      // silent
    } finally {
      setRemovingId(null);
    }
  };

  const handleMoveToCart = (item: WishlistItem) => {
    addItem({
      id: item.variantId ?? item.productId,
      name: `${item.productName}${item.variantLabel ? ` (${item.variantLabel})` : ""}`,
      price: item.finalPrice ?? 0,
      quantity: 1,
      imageUrl: item.imageUrl ?? "",
      meta: { metal: "", purity: "", weight: 0, purchaseIntent: 0 },
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="animate-pulse rounded-xl bg-gray-100 h-64"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-2 text-2xl font-semibold text-gray-900">My Wishlist</h1>
      <p className="text-sm text-gray-500 mb-8">
        {items.length} {items.length === 1 ? "item" : "items"} saved
        {!isAuthenticated && items.length > 0 && (
          <>
            {" "}on this device ·{" "}
            <button
              type="button"
              className="underline text-gray-700"
              onClick={() => window.dispatchEvent(new Event("aj:login-required"))}
            >
              Sign in to keep them in your account
            </button>
          </>
        )}
      </p>

      {items.length === 0 ? (
        <div className="py-20 text-center">
          <div className="text-5xl mb-6">🤍</div>
          <p className="text-lg font-medium text-gray-800 mb-2">
            Your wishlist is empty
          </p>
          <p className="text-sm text-gray-500 mb-6">
            Save pieces you love and come back to them anytime.
          </p>
          <Link
            to="/products"
            className="inline-block rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-black transition"
          >
            Explore Jewellery
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="group rounded-xl border border-gray-200 bg-white overflow-hidden hover:shadow-md transition-shadow"
            >
              {/* Image */}
              <Link to={`/products/${item.productId}`} className="block relative overflow-hidden aspect-square bg-gray-50">
                {item.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.productName}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-4xl text-gray-200">
                    💍
                  </div>
                )}
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleRemove(item.id); }}
                  disabled={removingId === item.id}
                  className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 shadow text-rose-500 hover:bg-rose-50 hover:text-rose-600 transition-colors disabled:opacity-50"
                  title="Remove from wishlist"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M6 18L18 6M6 6l12 12" stroke="currentColor" strokeWidth={2} strokeLinecap="round" fill="none" />
                  </svg>
                </button>
              </Link>

              {/* Info */}
              <div className="p-4">
                <Link
                  to={`/products/${item.productId}`}
                  className="text-sm font-semibold text-gray-900 hover:text-amber-800 line-clamp-2 leading-snug"
                >
                  {item.productName}
                </Link>
                {item.variantLabel && (
                  <p className="text-xs text-gray-500 mt-0.5">{item.variantLabel}</p>
                )}
                <p className="mt-2 text-base font-bold text-gray-900">
                  {item.finalPrice != null ? `₹${item.finalPrice.toLocaleString("en-IN")}` : "Price on request"}
                </p>
                {item.inStock === false && <p className="text-xs text-rose-600 mt-0.5">Out of stock</p>}
                <p className="text-xs text-gray-400 mt-0.5">
                  Added{" "}
                  {new Date(item.addedAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </p>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => handleMoveToCart(item)}
                    disabled={item.finalPrice == null || item.inStock === false}
                    className="flex-1 rounded-lg bg-gray-900 py-2 text-xs font-medium text-white hover:bg-black transition disabled:opacity-40"
                  >
                    Add to Cart
                  </button>
                  <Link
                    to={`/products/${item.productId}`}
                    className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 transition"
                  >
                    View
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
