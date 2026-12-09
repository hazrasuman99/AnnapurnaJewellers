import { Link } from "react-router-dom";
import type { CartItem } from "../types/cart";
import { summariseCartGst } from "../utils/gst";
import { PriceTag, StickyActionBar } from "../../components/ui";

interface Props {
  items: CartItem[];
  coupon?: { code: string; discountAmount: number } | null;
}

/** Phone-only bar above the tabs: GST-inclusive total (after coupon) and Checkout. */
const MobileCheckoutBar = ({ items, coupon }: Props) => {
  if (items.length === 0) return null;
  const total = summariseCartGst(items).subtotalInclGst - (coupon?.discountAmount ?? 0);
  const count = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <StickyActionBar aboveTabs>
      <div>
        <p className="text-xs text-ink-muted">{count} item{count !== 1 ? "s" : ""}{coupon ? ` · ${coupon.code} applied` : ""}</p>
        <PriceTag amount={total} inclGst />
      </div>
      <Link
        to="/checkout"
        state={{ coupon }}
        className="ml-auto no-underline inline-flex items-center min-h-tap rounded-control bg-accent px-6 text-sm font-semibold text-on-accent"
      >
        Checkout
      </Link>
    </StickyActionBar>
  );
};

export default MobileCheckoutBar;
