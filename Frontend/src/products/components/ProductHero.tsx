import ImageGallery from "./ImageGallery";
import { useAnimatedNumber } from "../hooks/useAnimatedNumber";
import TrustBadges from "./TrustBadges";

type ProductHeroProps = {
  product: any;
  selectedVariant: any;
  onVariantChange: (v: any) => void;
  onAddToCart: () => void;
};

export default function ProductHero({
  product,
  selectedVariant,
  onVariantChange,
  onAddToCart,
}: ProductHeroProps) {
  // ✅ HOOK AT TOP LEVEL (CORRECT)
  const { displayValue, animating } = useAnimatedNumber(
    selectedVariant.finalPrice,
  );

  return (
    <div className="grid md:grid-cols-2 gap-6 md:gap-14 items-start">
      {/* Image gallery */}
      <ImageGallery images={product.images} alt={product.name} />

      {/* Decision panel */}
      <div className="space-y-8">
        {/* Category */}
        <p className="text-xs tracking-widest uppercase text-gray-500">
          {product.category}
        </p>

        {/* Name */}
        <h1 className="text-3xl md:text-4xl font-serif font-medium text-gray-900 leading-tight">
          {product.name}
        </h1>

        {/* Price (animated) */}
        <p
          className={`
            text-2xl font-semibold text-gray-900
            transition-all duration-300
            ${animating ? "opacity-0 translate-y-1" : "opacity-100 translate-y-0"}
          `}
        >
          ₹{displayValue.toLocaleString("en-IN")}
        </p>

        {/* Trust */}
        <p className="text-sm text-gray-600">
          Certified purity · Transparent pricing · Secure purchase
        </p>

        {/* Variants */}
        <div className="space-y-3">
          <p className="font-medium text-gray-800">Choose variant</p>

          {product.variants.map((v: any) => {
            const active = v.variantId === selectedVariant.variantId;

            return (
              <button
                key={v.variantId}
                onClick={() => onVariantChange(v)}
                className={`w-full text-left rounded-lg border px-4 py-3 transition ${
                  active
                    ? "border-gray-900 bg-gray-50"
                    : "border-gray-200 hover:border-gray-400"
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className="text-sm">
                    {v.metalName} · {v.purityName} · {v.weightInGrams}g
                  </span>
                  <span className="text-sm font-medium">
                    ₹{v.finalPrice.toLocaleString("en-IN")}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Trust badges */}
        <TrustBadges />

        {/* Primary CTA */}
        <button
          onClick={onAddToCart}
          className="w-full bg-gray-900 text-white py-4 rounded-lg font-medium hover:bg-black transition"
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
}
