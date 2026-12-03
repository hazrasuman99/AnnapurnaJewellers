import { Link } from "react-router-dom";
import { CartItem } from "../types/cart";

const MobileCheckoutBar = ({ items }: { items: CartItem[] }) => {
  if (items.length === 0) return null;

  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white px-4 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.06)] md:hidden">
      <div className="flex items-center justify-between">
        {/* Total */}
        <div>
          <p className="text-xs text-gray-500">Total</p>
          <p className="text-base font-semibold text-gray-900">
            ₹{total.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-gray-500">Inclusive of taxes</p>
        </div>

        {/* CTA */}
        <Link
          to="/checkout"
          className="rounded-md bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-gray-800"
        >
          Checkout
        </Link>
      </div>
    </div>
  );
};

export default MobileCheckoutBar;
