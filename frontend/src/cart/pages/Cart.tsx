import CartItemRow from "../components/CartItemRow";
import CartSummary from "../components/CartSummary";
import { Link } from "react-router-dom";
import { useCart } from "../contexts/CartContext";
import MobileCheckoutBar from "../components/MobileCheckoutBar";

const Cart = () => {
  const { items } = useCart();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 pb-28">
      <h1 className="mb-8 text-2xl font-semibold text-gray-900">
        Your Shopping Bag
      </h1>

      {items.length === 0 ? (
        /* ================= EMPTY CART ================= */
        <div className="text-center py-20">
          <p className="text-lg font-medium text-gray-800 mb-2">
            Your cart is empty
          </p>
          <p className="text-sm text-gray-600 mb-6">
            Looks like you haven’t added any jewellery yet.
          </p>

          <Link
            to="/products"
            className="
              inline-block
              rounded-lg
              bg-gray-900
              px-6 py-3
              text-sm font-medium text-white
              hover:bg-black
              transition
            "
          >
            Explore Jewellery
          </Link>
        </div>
      ) : (
        <div className="grid gap-12 md:grid-cols-3">
          {/* ================= ITEMS ================= */}
          <div className="md:col-span-2 space-y-4">
            {items.map((item) => (
              <CartItemRow key={item.id} item={item} />
            ))}
          </div>

          {/* ================= SUMMARY ================= */}
          <div className="md:sticky md:top-28 space-y-4 h-fit">
            <CartSummary items={items} />

            {/* Delivery reassurance */}
            <div className="rounded-xl border px-4 py-3 text-sm text-gray-700 bg-[color:var(--bg-secondary)]">
              <p className="font-medium text-gray-900 mb-1">
                Estimated delivery
              </p>
              <p className="text-gray-600">
                5–8 working days · Secure insured shipping
              </p>
            </div>

            {/* Checkout CTA */}
            <Link
              to="/checkout"
              className="
                block
                rounded-lg
                bg-gray-900
                px-6 py-4
                text-center
                text-sm font-medium text-white
                hover:bg-black
                transition
              "
            >
              Proceed to Secure Checkout
            </Link>

            {/* Trust micro-copy */}
            <p className="text-xs text-gray-500 text-center">
              Certified purity · Easy returns · Trusted by thousands
            </p>
          </div>
        </div>
      )}
      <MobileCheckoutBar items={items} />
    </div>
  );
};

export default Cart;
