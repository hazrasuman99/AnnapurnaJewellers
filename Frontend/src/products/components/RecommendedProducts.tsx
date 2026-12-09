import { useEffect, useState } from "react";
import { getRecommendations, type ProductListItem } from "../../services/productApi";
import ProductCard from "./ProductCard";

/** "You may also like" row shown under every product. Hidden if there's nothing to recommend. */
export default function RecommendedProducts({ productId }: { productId: string }) {
  const [items, setItems] = useState<ProductListItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    setItems([]);
    getRecommendations(productId)
      .then((data) => { if (!cancelled) setItems(data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [productId]);

  if (items.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-4 py-10" aria-labelledby="recommended-heading">
      <h2 id="recommended-heading" className="text-2xl font-semibold text-gray-900 mb-1">
        You may also like
      </h2>
      <p className="text-sm text-gray-500 mb-6">Handpicked pieces similar to this one.</p>

      <div className="flex gap-5 overflow-x-auto snap-x snap-mandatory pb-3 -mx-4 px-4">
        {items.map((p) => (
          <div key={p.productId} className="snap-start shrink-0 w-56 sm:w-64">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}
