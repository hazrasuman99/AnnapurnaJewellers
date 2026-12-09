import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

/**
 * Bottom action bar for product, cart and checkout on phones: summary on the left,
 * primary action on the right, above the home indicator. Hidden from `md` up unless `alwaysVisible`.
 */
export default function StickyActionBar({ children, alwaysVisible, aboveTabs, className }: { children: ReactNode; alwaysVisible?: boolean; /** sit on top of the bottom tab bar */ aboveTabs?: boolean; className?: string }) {
  return (
    <div
      className={cx(
        "fixed inset-x-0 z-sticky bg-surface/95 backdrop-blur border-t border-line shadow-raised px-4 pt-3 flex items-center gap-3",
        aboveTabs ? "bottom-[calc(var(--bottombar-h)+var(--safe-bottom)+1px)] pb-3" : "bottom-0 pb-[calc(12px+var(--safe-bottom))]",
        !alwaysVisible && "md:hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}
