import { useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard";
import StoryInsert from "./StoryInsert";
import api from "../../utils/axios";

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

type ProductGalleryProps = {
  products: Product[];
};

export default function ProductGallery({ products }: ProductGalleryProps) {
  const [deliveryMap, setDeliveryMap] = useState<
    Record<string, DeliveryPromise>
  >({});

  // 🔒 Cache: variant-set-key → promise
  const previewCacheRef = useRef<Record<string, DeliveryPromise>>({});

  useEffect(() => {
    if (products.length === 0) return;

    // 🧠 Build deterministic cache key
    const variantSetKey =
      "vset:" +
      products
        .map((p) => p.productId)
        .sort()
        .join("|");

    // ✅ Cache hit → reuse
    const cached = previewCacheRef.current[variantSetKey];
    if (cached) {
      const map: Record<string, DeliveryPromise> = {};
      products.forEach((p) => {
        map[p.productId] = cached;
      });
      setDeliveryMap(map);
      return;
    }

    // ❌ Cache miss → call backend
    const payload = {
      items: products.map((p) => ({
        productId: p.productId,
        quantity: 1,
      })),
    };

    api
      .post("/orders/delivery-promise/preview", payload)
      .then((res) => {
        const promise: DeliveryPromise = res.data;

        // 🧠 Store in cache
        previewCacheRef.current[variantSetKey] = promise;

        const map: Record<string, DeliveryPromise> = {};
        products.forEach((p) => {
          map[p.productId] = promise;
        });

        setDeliveryMap(map);
      })
      .catch(() => {
        // Silent fail: promise preview is advisory
      });
  }, [products]);

  if (products.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <p style={{ color: "var(--text-secondary)" }}>
          Try exploring a different style or occasion.
        </p>
      </div>
    );
  }

  const heroProducts = products.slice(0, 3);
  const restProducts = products.slice(3); // was slice(4) — index 3 was silently dropped

  return (
    <section className="max-w-7xl mx-auto px-4 py-20 space-y-28">
      {/* HERO MOSAIC */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-stretch">
        <div className="md:col-span-2 md:scale-[1.05]">
          <ProductCard
            product={heroProducts[0]}
            deliveryPromise={deliveryMap[heroProducts[0].productId]}
          />
        </div>

        <div className="flex flex-col gap-10">
          {heroProducts.slice(1).map((product) => (
            <ProductCard
              key={product.productId}
              product={product}
              deliveryPromise={deliveryMap[product.productId]}
            />
          ))}
        </div>
      </div>

      <StoryInsert />

      {/* MAIN GRID */}
      <div className="mt-40">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-8 md:gap-x-10 md:gap-y-28">
          {restProducts.map((product, index) => {
            const isOffset = index % 4 === 1 || index % 4 === 3;

            return (
              <div
                key={product.productId}
                className={isOffset ? "md:translate-y-20" : ""}
              >
                <ProductCard
                  product={product}
                  deliveryPromise={deliveryMap[product.productId]}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
