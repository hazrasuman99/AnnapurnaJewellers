import { CartItem } from "../types/cart";

const CartSummary = ({ items }: { items: CartItem[] }) => {
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 text-sm">
      {/* Heading */}
      <h2 className="mb-4 text-base font-semibold text-gray-900">
        Order Summary
      </h2>

      {/* Price Breakdown */}
      <div className="space-y-3">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>₹{total.toLocaleString("en-IN")}</span>
        </div>

        <div className="flex justify-between text-gray-600">
          <span>Shipping</span>
          <span className="text-gray-500">Calculated at checkout</span>
        </div>

        <div className="flex justify-between text-gray-600">
          <span>Taxes</span>
          <span className="text-gray-500">Included</span>
        </div>
      </div>

      {/* Divider */}
      <div className="my-4 border-t border-gray-200" />

      {/* Total */}
      <div className="flex justify-between text-base font-semibold text-gray-900">
        <span>Total</span>
        <span>₹{total.toLocaleString("en-IN")}</span>
      </div>

      {/* EMI Hint */}
      <p className="mt-2 text-xs text-gray-500">
        EMI options available during checkout
      </p>
    </div>
  );
};

export default CartSummary;
