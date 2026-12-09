import { Link } from "react-router-dom";
import { useExperience } from "../contexts/ExperienceContext";
import { getExperience } from "../experiences";
import type { Crop } from "../experiences/types";
import { cropStyle } from "./experience/FestiveCards";

type CollectionItem = {
  title: string;
  subtitle: string;
  image: string;
  search: string; // query param for /products?search=...
} & Crop;

const collections: CollectionItem[] = [
  {
    title: "Gold Rings",
    subtitle: "Symbols of love & commitment",
    image: "/collections/rings.jpg",
    search: "rings",
  },
  {
    title: "Bridal Jewellery",
    subtitle: "Crafted for your big day",
    image: "/collections/bridal.jpg",
    search: "bridal",
  },
  {
    title: "Silver Ornaments",
    subtitle: "Elegant everyday classics",
    image: "/collections/silver.jpg",
    search: "silver",
  },
  {
    title: "Daily Wear",
    subtitle: "Graceful designs for every day",
    image: "/collections/dailywear.jpg",
    search: "daily wear",
  },
];

const FeaturedCollections = () => {
  // A live festival brings its own collections, heading and photos
  const festival = getExperience(useExperience().mode);
  const items: CollectionItem[] = festival?.collections.items ?? collections;
  const title = festival?.collections.title ?? "Explore Our Collections";
  const subtitle = festival?.collections.subtitle ?? "Handpicked designs to suit every occasion, crafted with purity and care.";

  return (
    <section className="bg-[color:var(--bg-secondary)] py-16">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-800 mb-3">
            {title}
          </h2>
          <p className="text-gray-600 max-w-xl mx-auto">{subtitle}</p>
        </div>

        {/* Collection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {items.map((item, index) => (
            <Link
              key={index}
              to={`/products?search=${encodeURIComponent(item.search)}`}
              className="
                relative group cursor-pointer
                rounded-2xl overflow-hidden
                transition-all duration-500
                hover:shadow-xl
              "
            >
              {/* Image */}
              {festival ? (
                <img src={item.image} alt="" loading="lazy" className="festive-crop absolute inset-0 h-full w-full object-cover" style={cropStyle(item)} />
              ) : (
                <div
                  className="absolute inset-0 bg-cover bg-center transition-transform duration-[3000ms] group-hover:scale-110"
                  style={{ backgroundImage: `url('${item.image}')` }}
                />
              )}

              {/* Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />

              {/* Text */}
              <div className="relative z-10 bottom-0 left-0 right-0 p-6 text-white flex flex-col justify-end min-h-[280px]">
                <h3 className="text-2xl font-semibold mb-1">{item.title}</h3>
                <p className="text-sm text-gray-200">{item.subtitle}</p>

                <span className="inline-block mt-4 text-sm font-medium text-yellow-300 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedCollections;
