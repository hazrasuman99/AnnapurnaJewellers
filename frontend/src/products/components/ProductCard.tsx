import { Link } from "react-router-dom";

type Product = {
  productId: string;
  name: string;
  category: string;
  primaryImageUrl: string;
  startingPrice: number;
};

type DeliveryPromise = {
  from: string;
  to: string;
  basis: string;
};

type ProductCardProps = {
  product: Product;
  deliveryPromise?: DeliveryPromise;
};

function formatDeliveryRange(promise?: DeliveryPromise) {
  if (!promise) return null;

  const from = new Date(promise.from);
  const to = new Date(promise.to);

  if (isNaN(from.getTime()) || isNaN(to.getTime())) return null;

  const diffDays = Math.max(
    1,
    Math.ceil((to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)),
  );

  const start = Math.max(diffDays - 3, 1);

  return {
    text: `Delivery in ${start}–${diffDays} days`,
    basis:
      promise.basis === "ReadyStock"
        ? "Ready stock"
        : promise.basis === "MadeToOrder"
          ? "Made to order"
          : "Custom crafted",
  };
}

export default function ProductCard({
  product,
  deliveryPromise,
}: ProductCardProps) {
  const delivery = formatDeliveryRange(deliveryPromise);

  return (
    <Link
      to={`/products/${product.productId}`}
      className="group block no-underline"
    >
      {/* Card */}
      <div className="relative overflow-hidden rounded-xl transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-lg">
        <div className="aspect-[3/4] overflow-hidden">
          <img
            src={product.primaryImageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>

        <div className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/5" />
      </div>

      {/* Content */}
      <div className="mt-4 space-y-1 px-1 text-center">
        <p className="text-xs tracking-widest uppercase text-gray-500">
          {product.category}
        </p>

        <h3 className="text-base font-medium leading-snug text-gray-900 transition-colors group-hover:text-gray-700">
          {product.name}
        </h3>

        <p className="text-sm font-semibold text-gray-900">
          ₹{product.startingPrice.toLocaleString("en-IN")}
        </p>
      </div>
    </Link>
  );
}
