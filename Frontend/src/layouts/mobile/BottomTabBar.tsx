import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../cart/contexts/CartContext";
import { cx } from "../../lib/cx";
import type { TabKey } from "../../routes/registry";

interface Tab { key: TabKey; label: string; icon: string; to: string; needsLogin?: boolean; hiddenForGuests?: boolean; }

const TABS: Tab[] = [
  { key: "home", label: "Home", icon: "🏠", to: "/" },
  { key: "shop", label: "Shop", icon: "💍", to: "/products" },
  { key: "wishlist", label: "Wishlist", icon: "♡", to: "/wishlist" },
  { key: "cart", label: "Bag", icon: "🛍️", to: "/cart", needsLogin: true, hiddenForGuests: true },
  { key: "account", label: "Account", icon: "👤", to: "/account", needsLogin: true },
];

/** Phone bottom navigation. Login-only tabs open the login sheet when signed out; the Bag is shown only when signed in. */
export default function BottomTabBar({ active, onLoginRequired }: { active?: TabKey; onLoginRequired: () => void }) {
  const { isAuthenticated } = useAuth();
  const { totalItems } = useCart();
  const tabs = TABS.filter((t) => isAuthenticated || !t.hiddenForGuests);

  return (
    <nav
      aria-label="Main"
      className="md:hidden fixed inset-x-0 bottom-0 z-nav box-content h-[var(--bottombar-h)] overflow-hidden bg-surface/95 backdrop-blur border-t border-line pb-[var(--safe-bottom)]"
    >
      <ul className={cx("grid h-[var(--bottombar-h)]", tabs.length === 5 ? "grid-cols-5" : "grid-cols-4")}>
        {tabs.map((t) => {
          const selected = active === t.key;
          const content = (
            <>
              <span className="relative text-xl leading-none" aria-hidden="true">
                {t.icon}
                {t.key === "cart" && totalItems > 0 && (
                  <span className="absolute -top-1.5 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-on-accent text-[11px] font-semibold flex items-center justify-center">
                    {totalItems > 99 ? "99+" : totalItems}
                  </span>
                )}
              </span>
              <span className={cx("text-[11px]", selected ? "font-semibold text-accent" : "text-ink-muted")}>{t.label}</span>
            </>
          );
          const cls = "no-underline h-full w-full flex flex-col items-center justify-center gap-1";
          return (
            <li key={t.key}>
              {t.needsLogin && !isAuthenticated ? (
                <button type="button" className={cls} onClick={onLoginRequired}>{content}</button>
              ) : (
                <Link to={t.to} className={cls} aria-current={selected ? "page" : undefined}>{content}</Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
