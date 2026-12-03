import { CartItem } from "../types/cart";
import { useCart } from "../contexts/CartContext";

const CartItemRow = ({ item }: { item: CartItem }) => {
  const { removeItem, updateQuantity } = useCart();

  return (
    <div className="flex gap-4 rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
      {/* Image */}
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100">
        <img
          src={item.imageUrl || "/placeholder-jewellery.jpg"}
          alt={item.name}
          className="h-full w-full object-cover"
        />
      </div>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div>
          <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
          <p className="mt-0.5 text-xs text-gray-500">
            {item.meta.metal} · {item.meta.weight}g
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            ₹{item.price.toLocaleString("en-IN")} each
          </p>
        </div>

        {/* Quantity controls + remove */}
        <div className="mt-3 flex items-center gap-4">
          <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden">
            <button
              onClick={() => updateQuantity(item.id, item.quantity - 1)}
              className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 transition-colors text-sm"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="px-3 py-1.5 text-sm font-medium text-gray-900 min-w-[2rem] text-center tabular-nums">
              {item.quantity}
            </span>
            <button
              onClick={() => updateQuantity(item.id, item.quantity + 1)}
              className="px-3 py-1.5 text-gray-600 hover:bg-gray-100 transition-colors text-sm"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>

          <button
            onClick={() => removeItem(item.id)}
            className="text-xs text-red-500 hover:text-red-700 transition-colors"
          >
            Remove
          </button>
        </div>
      </div>

      {/* Line total */}
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-gray-900">
          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
        </p>
        {item.quantity > 1 && (
          <p className="mt-0.5 text-xs text-gray-400">
            {item.quantity} × ₹{item.price.toLocaleString("en-IN")}
          </p>
        )}
      </div>
    </div>
  );
};

export default CartItemRow;
