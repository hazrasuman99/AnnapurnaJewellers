import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../utils/axios";
import { useExperience } from "../contexts/ExperienceContext";
import { getExperience } from "../experiences";

type CatalogueItem = {
  productId: string;
  name: string;
  primaryImageUrl: string;
  startingPrice: number;
  category: string;
};

const TAGS: Record<number, string> = {
  0: "Most Loved",
  1: "Bridal Favourite",
  3: "Trending",
  5: "Customer Pick",
};

const PopularProducts = () => {
  const [products, setProducts] = useState<CatalogueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const festival = getExperience(useExperience().mode);
  const picks = festival?.picks;
  const tags: Record<number, string> = picks ? Object.fromEntries(picks.tags.map((t, i) => [[0, 1, 3, 5][i], t])) : TAGS;

  useEffect(() => {
    const load = (params: Record<string, unknown>) =>
      api
        .get<{ items: CatalogueItem[] } | CatalogueItem[]>("/catalogue", { params: { pageSize: 6, sortBy: "newest", ...params } })
        .then((res) => (Array.isArray(res.data) ? res.data : res.data.items ?? []));

    setLoading(true);
    // Festival picks first, topped up with the newest pieces so the grid is always full
    Promise.all([picks ? load({ search: picks.search }) : Promise.resolve([]), load({})])
      .then(([matched, newest]) => {
        const seen = new Set(matched.map((p) => p.productId));
        setProducts([...matched, ...newest.filter((p) => !seen.has(p.productId))].slice(0, 6));
      })
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, [picks?.search]);

  return (
    <section className="bg-[color:var(--bg-primary)] py-20">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            {picks?.title ?? "Popular Picks"}
          </h2>
          <p className="text-gray-600 max-w-xl mx-auto">
            {picks?.subtitle ?? "Jewellery our customers love and choose again and again."}
          </p>
        </div>

        {/* Loading skeletons */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-[color:var(--bg-secondary)] rounded-2xl overflow-hidden animate-pulse"
              >
                <div className="w-full h-72 bg-gray-200" />
                <div className="p-5 text-center space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mx-auto" />
                  <div className="h-3 bg-gray-200 rounded w-1/2 mx-auto" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Products Grid */}
        {!loading && products.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
            {products.map((product, index) => (
              <Link
                key={product.productId}
                to={`/products/${product.productId}`}
                className="
                  group relative
                  bg-[color:var(--bg-secondary)]
                  rounded-2xl overflow-hidden
                  cursor-pointer
                  transition-all duration-500
                  hover:shadow-xl
                "
              >
                {/* Tag */}
                {tags[index] && (
                  <span className="absolute top-4 left-4 z-10 bg-[color:var(--accent)] text-white text-xs font-semibold px-3 py-1 rounded-full shadow">
                    {tags[index]}
                  </span>
                )}

                {/* Image */}
                <div className="overflow-hidden">
                  <img
                    src={product.primaryImageUrl}
                    alt={product.name}
                    className="w-full h-72 object-cover transition-transform duration-[3000ms] group-hover:scale-110"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = "/placeholder-jewellery.jpg";
                    }}
                  />
                </div>

                {/* Info */}
                <div className="p-5 text-center">
                  <h3 className="font-semibold text-gray-800 mb-1">
                    {product.name}
                  </h3>
                  {product.startingPrice > 0 && (
                    <p className="text-sm text-gray-500 mb-2">
                      From ₹{product.startingPrice.toLocaleString("en-IN")}
                    </p>
                  )}
                  <span
                    className="
                      relative inline-block
                      text-sm text-[color:var(--accent)]
                      after:absolute after:left-0 after:-bottom-1
                      after:h-[1px] after:w-0
                      after:bg-[color:var(--accent)]
                      after:transition-all after:duration-300
                      group-hover:after:w-full
                    "
                  >
                    View Details →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Empty state fallback */}
        {!loading && products.length === 0 && (
          <p className="text-center text-gray-500 py-12">
            Check back soon for our latest pieces.
          </p>
        )}

        {/* CTA */}
        <div className="text-center mt-14">
          <Link
            to="/products"
            className="
              px-8 py-3 rounded-full
              border border-[color:var(--accent)]
              text-[color:var(--accent)]
              transition-all duration-300
              hover:bg-[color:var(--accent)]
              hover:text-white
              hover:shadow-[0_0_20px_var(--accent-soft)]
            "
          >
            View All Products
          </Link>
        </div>
      </div>
    </section>
  );
};

export default PopularProducts;
