import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { type ProductListItem } from "../services/productApi";
import { useProducts } from "../hooks/queries/products";
import { Skeleton } from "../components/ui";

import CollectionIntro from "../products/components/CollectionIntro";
import ExploreBar from "../products/components/ExploreBar";
import ProductGallery from "../products/components/ProductGallery";
import TrustFooter from "../products/components/TrustFooter";

type Product = ProductListItem;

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
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") ?? "";

  const productsQuery = useProducts();
  const allProducts: Product[] = useMemo(() => productsQuery.data ?? [], [productsQuery.data]);
  const loading = productsQuery.isLoading;
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const [searchTerm, setSearchTerm] = useState(urlSearch);
  const [selectedOccasion, setSelectedOccasion] = useState<string | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string | null>(null);
  const [selectedMetal, setSelectedMetal] = useState<string | null>(null);
  const [sortOption, setSortOption] = useState("most-loved");

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  /* Sync searchTerm when the URL changes (e.g. user searches from navbar) */
  useEffect(() => {
    setSearchTerm(urlSearch);
    setVisibleCount(BATCH_SIZE);
  }, [urlSearch]);


  /* Clear ?search= from the URL when the user clears the term */
  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
    if (!term) {
      setSearchParams((prev) => {
        prev.delete("search");
        return prev;
      });
    }
  };

  const filteredProducts = useMemo(() => {
    let list = [...allProducts];

    /* Text search — name, category */
    const q = searchTerm.toLowerCase().trim();
    if (q) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q),
      );
    }

    if (selectedOccasion) {
      const allowed = OCCASION_MAP[selectedOccasion] || [];
      list = list.filter((p) =>
        allowed.some((cat) =>
          p.category.toLowerCase().includes(cat.toLowerCase()),
        ),
      );
    }

    /* Metal: Diamond = any diamond-set piece; Gold/Silver = that metal */
    if (selectedMetal) {
      list = list.filter((p) =>
        selectedMetal === "Diamond"
          ? !!p.hasDiamond
          : (p.metals ?? []).some((m) => m.toLowerCase() === selectedMetal.toLowerCase()),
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
  }, [allProducts, searchTerm, selectedOccasion, selectedStyle, selectedMetal, sortOption]);

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [selectedOccasion, selectedStyle, selectedMetal, sortOption, searchTerm]);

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
      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-4" aria-busy="true" aria-label="Loading jewellery collection">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="space-y-2"><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="h-4 w-3/4" rounded="control" /></div>
        ))}
      </div>
    );
  }

  return (
    <>
      <CollectionIntro />

      {/* Search result banner */}
      {searchTerm && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-sm">
            <span className="text-amber-900">
              Showing <span className="font-semibold">{filteredProducts.length}</span> result{filteredProducts.length !== 1 ? "s" : ""} for{" "}
              <span className="font-semibold">"{searchTerm}"</span>
            </span>
            <button
              onClick={() => handleSearchChange("")}
              className="text-amber-700 hover:text-amber-900 hover:underline"
            >
              Clear search ✕
            </button>
          </div>
        </div>
      )}

      <ExploreBar
        selectedOccasion={selectedOccasion}
        selectedStyle={selectedStyle}
        selectedMetal={selectedMetal}
        onMetalChange={setSelectedMetal}
        sortOption={sortOption}
        onOccasionChange={setSelectedOccasion}
        onStyleChange={setSelectedStyle}
        onSortChange={setSortOption}
      />

      {/* No results */}
      {filteredProducts.length === 0 && !loading && (
        <div className="max-w-7xl mx-auto px-4 py-20 text-center">
          <p className="text-gray-500 text-lg mb-2">No products found</p>
          {searchTerm && (
            <p className="text-sm text-gray-400">
              Try a different search term or{" "}
              <button
                onClick={() => handleSearchChange("")}
                className="text-[color:var(--accent)] hover:underline"
              >
                browse all jewellery
              </button>.
            </p>
          )}
        </div>
      )}

      <ProductGallery products={visibleProducts} />

      <div ref={loadMoreRef} className="h-12" />

      <TrustFooter />
    </>
  );
}
