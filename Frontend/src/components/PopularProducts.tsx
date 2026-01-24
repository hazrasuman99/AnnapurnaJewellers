type PopularProduct = {
  id: number;
  name: string;
  image: string;
  tag?: string;
};

const popularProducts: PopularProduct[] = [
  {
    id: 1,
    name: "Classic Gold Ring",
    image: "/products/rings.jpg",
    tag: "Most Loved",
  },
  {
    id: 2,
    name: "Bridal Necklace Set",
    image: "/products/bridal.jpg",
    tag: "Bridal Favourite",
  },
  {
    id: 3,
    name: "Elegant Silver Anklet",
    image: "/products/silver.jpg",
  },
  {
    id: 4,
    name: "Daily Wear Gold Chain",
    image: "/products/chain.jpg",
    tag: "Trending",
  },
  {
    id: 5,
    name: "Minimal Gold Earrings",
    image: "/products/dailywear.jpg",
  },
  {
    id: 6,
    name: "Traditional Bangles",
    image: "/products/bangle.jpg",
    tag: "Customer Pick",
  },
];

const PopularProducts = () => {
  return (
    <section className="bg-[color:var(--bg-primary)] py-20">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            Popular Picks
          </h2>
          <p className="text-gray-600 max-w-xl mx-auto">
            Jewellery our customers love and choose again and again.
          </p>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8">
          {popularProducts.map((product) => (
            <div
              key={product.id}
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
              {product.tag && (
                <span className="absolute top-4 left-4 z-10 bg-[color:var(--accent)] text-white text-xs font-semibold px-3 py-1 rounded-full shadow">
                  {product.tag}
                </span>
              )}

              {/* Image */}
              <div className="overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-72 object-cover transition-transform duration-[3000ms] group-hover:scale-110"
                />
              </div>

              {/* Info */}
              <div className="p-5 text-center">
                <h3 className="font-semibold text-gray-800 mb-2">
                  {product.name}
                </h3>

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
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-14">
          <button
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
          </button>
        </div>
      </div>
    </section>
  );
};

export default PopularProducts;
