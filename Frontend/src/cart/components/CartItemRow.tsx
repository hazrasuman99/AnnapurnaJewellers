import { CartItem } from "../types/cart";

const CartItemRow = ({ item }: { item: CartItem }) => {
  return (
    <div className="flex gap-5 rounded-lg border border-gray-200 bg-white p-5">
      {/* Product Image */}
      <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
        <img
          src={item.imageUrl}
          alt={item.name}
          className="h-full w-full object-cover"
        />
      </div>

      {/* Product Details */}
      <div className="flex flex-1 flex-col justify-between">
        <div>
          <p className="text-sm font-medium text-gray-900">{item.name}</p>

          {/* Micro-details */}
          <p className="mt-1 text-xs text-gray-500">
            Quantity: {item.quantity}
          </p>
        </div>

        {/* Soft actions (Phase 2 will activate these) */}
        <div className="text-gray-400 hover:text-gray-700 transition">
          <button type="button" className="hover:text-gray-700">
            Remove from bag
          </button>
        </div>
      </div>

      {/* Price */}
      <div className="flex items-start">
        <p className="text-sm font-semibold text-gray-900">
          ₹{item.price.toLocaleString("en-IN")}
        </p>
      </div>
    </div>
  );
};

export default CartItemRow;
