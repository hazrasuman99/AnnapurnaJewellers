import { useEffect, useMemo, useRef, useState } from "react";
import { getProducts } from "../services/productApi";

import CollectionIntro from "../products/components/CollectionIntro";
import ExploreBar from "../products/components/ExploreBar";
import ProductGallery from "../products/components/ProductGallery";
import TrustFooter from "../products/components/TrustFooter";

type Product = {
  productId: string;
  name: string;
  category: string;
  primaryImageUrl: string;
  startingPrice: number;
};

const BATCH_SIZE = 8;

const OCCASION_MAP: Record<string, string[]> = {
  Wedding: ["Ring", "Necklace", "Bangles"],
  "Daily Wear": ["Ring", "Earrings"],
  Gifting: ["Ring", "Pendant", "Earrings"],
  Festive: ["Necklace", "Bangles", "Earrings"],
};

const STYLE_MAP: Record<string, string[]> = {
  Minimal: ["Ring", "Stud"],
  Timeless: ["Necklace", "Bangles"],
  Statement: ["Necklace"],
  Bold: ["Bangles"],
};

export default function Products() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [loading, setLoading] = useState(true);

  const [selectedOccasion, setSelectedOccasion] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [sortOption, setSortOption] = useState("most-loved");

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    getProducts()
      .then(setAllProducts)
      .finally(() => setLoading(false));
  }, []);

  const filteredProducts = useMemo(() => {
    let list = [...allProducts];

    if (selectedOccasion) {
      const allowed = OCCASION_MAP[selectedOccasion] || [];
      list = list.filter((p) =>
        allowed.some((cat) =>
          p.category.toLowerCase().includes(cat.toLowerCase()),
        ),
      );
    }

    if (selectedStyle) {
      const keywords = STYLE_MAP[selectedStyle] || [];
      list = [
        ...list.filter((p) =>
          keywords.some((k) => p.name.toLowerCase().includes(k.toLowerCase())),
        ),
        ...list.filter(
          (p) =>
            !keywords.some((k) =>
              p.name.toLowerCase().includes(k.toLowerCase()),
            ),
        ),
      ];
    }

    if (sortOption === "price-low") {
      list.sort((a, b) => a.startingPrice - b.startingPrice);
    } else if (sortOption === "price-high") {
      list.sort((a, b) => b.startingPrice - a.startingPrice);
    }

    return list;
  }, [allProducts, selectedOccasion, selectedStyle, sortOption]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [selectedOccasion, selectedStyle, sortOption]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);

  useEffect(() => {
    if (!loadMoreRef.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisibleCount((prev) =>
            Math.min(prev + BATCH_SIZE, filteredProducts.length),
          );
        }
      },
      { threshold: 0.8 },
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [filteredProducts.length]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-20 text-center text-gray-500">
        Loading jewellery collection…
      </div>
    );
  }

  return (
    <>
      <CollectionIntro />

      <ExploreBar
        selectedOccasion={selectedOccasion}
        selectedStyle={selectedStyle}
        sortOption={sortOption}
        onOccasionChange={setSelectedOccasion}
        onStyleChange={setSelectedStyle}
        onSortChange={setSortOption}
      />

      <ProductGallery products={visibleProducts} />

      <div ref={loadMoreRef} className="h-12" />

      <TrustFooter />
    </>
  );
}
