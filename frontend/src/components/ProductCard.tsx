import React, { useState } from "react";
import { FaRegHeart, FaHeart } from "react-icons/fa";
import "../styles/ProductCard.css";

interface Product {
  name: string;
  category: string;
  price: number;
  image: string;
}

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);

  const handleWishlistToggle = () => {
    setIsWishlisted((prev) => !prev);
  };

  return (
    <div
      className="relative w-full"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Wishlist Icon with Tooltip */}
      <div
        className="absolute top-3 left-3 z-30 cursor-pointer"
        onClick={handleWishlistToggle}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <div
          className={`relative rounded-full p-1 transition duration-300 border-2 ${
            isWishlisted
              ? "border-red-500 animate-pulse"
              : "border-gray-300 hover:border-yellow-400"
          }`}
        >
          {isWishlisted ? (
            <FaHeart className="text-red-500 heartbeat" />
          ) : (
            <FaRegHeart className="text-gray-700" />
          )}

          {/* Heart Tooltip */}
          {showTooltip && (
            <div className="absolute -top-10 left-7 bg-white text-gray-700 text-xs px-3 py-1 rounded shadow-lg opacity-90 transition-all duration-300 tooltip-custom">
              {isWishlisted ? "In Wishlist" : "Add to Wishlist"}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Tooltip on Card Hover (name + category) */}
      {isHovered && (
        <div className="absolute top-2 left-12 z-20 bg-white border border-gray-200 text-gray-700 text-xs px-3 py-2 rounded shadow-sm w-48 opacity-95">
          <p className="font-semibold truncate">{product.name}</p>
          <p className="text-gray-400 text-xs">{product.category}</p>
        </div>
      )}

      {/* Product Card (Image Only) */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden transition-transform duration-300 transform hover:scale-105">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-48 object-cover"
        />
      </div>
    </div>
  );
};

export default ProductCard;
