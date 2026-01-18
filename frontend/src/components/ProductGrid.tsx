import React, { useRef, useEffect, useState } from "react";
import ProductCard from "./ProductCard";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const demoProducts = [
  { name: "Gold Necklace", category: "Necklace", price: 45000, image: "/images/gold1.jpg" },
  { name: "Silver Ring", category: "Ring", price: 1500, image: "/images/silver1.jpg" },
  { name: "Kundan Set", category: "Bridal", price: 75000, image: "/images/kundan.jpg" },
  { name: "Diamond Stud", category: "Earrings", price: 25000, image: "/images/diamond.jpg" },
  { name: "Gold Bangles", category: "Bangles", price: 22000, image: "/images/gold1.jpg" },
  { name: "Gold Ring", category: "Ring", price: 25000, image: "/images/diamond.jpg" },
];

const ProductGrid = () => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const SCROLL_INTERVAL = 3000;
  const totalItems = demoProducts.length;
  const extendedList = [...demoProducts, ...demoProducts, ...demoProducts];

  const scrollToIndex = (index: number) => {
    const container = scrollRef.current;
    if (container) {
      const card = container.children[index] as HTMLElement;
      container.scrollTo({ left: card.offsetLeft, behavior: "smooth" });
    }
  };

  const handleNext = () => {
    const nextIndex = currentIndex + 1;
    setCurrentIndex(nextIndex);
    scrollToIndex(nextIndex);
  };

  const handlePrev = () => {
    const prevIndex = currentIndex - 1;
    setCurrentIndex(prevIndex);
    scrollToIndex(prevIndex);
  };

  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      const startIndex = demoProducts.length;
      const startCard = container.children[startIndex] as HTMLElement;
      container.scrollLeft = startCard.offsetLeft;
      setCurrentIndex(startIndex);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!isHovered) handleNext();
    }, SCROLL_INTERVAL);
    return () => clearInterval(interval);
  }, [currentIndex, isHovered]);

  useEffect(() => {
    if (currentIndex >= demoProducts.length * 2) {
      setTimeout(() => {
        const container = scrollRef.current;
        if (container) {
          const resetIndex = demoProducts.length;
          const card = container.children[resetIndex] as HTMLElement;
          container.scrollLeft = card.offsetLeft;
          setCurrentIndex(resetIndex);
        }
      }, 300);
    } else if (currentIndex <= demoProducts.length - 1) {
      setTimeout(() => {
        const container = scrollRef.current;
        if (container) {
          const resetIndex = demoProducts.length + totalItems - 1;
          const card = container.children[resetIndex] as HTMLElement;
          container.scrollLeft = card.offsetLeft;
          setCurrentIndex(resetIndex);
        }
      }, 300);
    }
  }, [currentIndex]);

  return (
    <section
      className="relative px-6 py-10 bg-gray-50"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <h2 className="text-2xl md:text-3xl font-bold text-center mb-6">Featured Products</h2>

      <div className="relative">
        {/* Left arrow */}
        <button
          className="absolute left-0 top-1/2 z-10 -translate-y-1/2 bg-white border rounded-full shadow p-2"
          onClick={handlePrev}
        >
          <FaChevronLeft />
        </button>

        {/* Scrollable product row */}
        <div
          ref={scrollRef}
          className="flex overflow-x-scroll no-scrollbar scroll-smooth gap-4"
        >
          {extendedList.map((product, idx) => (
            <div key={idx} className="min-w-[200px] max-w-[200px] shrink-0">
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        {/* Right arrow */}
        <button
          className="absolute right-0 top-1/2 z-10 -translate-y-1/2 bg-white border rounded-full shadow p-2"
          onClick={handleNext}
        >
          <FaChevronRight />
        </button>
      </div>

      {/* Pagination dots */}
      <div className="flex justify-center mt-4 space-x-2">
        {demoProducts.map((_, idx) => {
          const realIndex = (currentIndex - demoProducts.length) % demoProducts.length;
          const isActive = idx === (realIndex + demoProducts.length) % demoProducts.length;
          return (
            <div
              key={idx}
              className={`w-2.5 h-2.5 rounded-full ${
                isActive ? "bg-yellow-600" : "bg-gray-400"
              }`}
            />
          );
        })}
      </div>
    </section>
  );
};

export default ProductGrid;
