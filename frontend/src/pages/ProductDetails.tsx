import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import {
  getProductDetails,
  type ProductDetails,
  type ProductVariant,
} from "../services/productApi";
import { useCart } from "../cart/contexts/CartContext";

import ProductHero from "../products/components/ProductHero";
import AssuranceStrip from "../products/components/AssuranceStrip";
import ProductStory from "../products/components/ProductStory";
import ProductActions from "../products/components/ProductActions";
import PriceBreakup from "../products/components/PriceBreakup";
import MobileStickyAddToCart from "../products/components/MobileStickyAddToCart";
import EmiStoreStrip from "../products/components/EmiStoreStrip";
import ProductTestimonials from "../products/components/ProductTestimonials";

import ContactModal from "../components/ContactModal";
import StoreLocationModal from "../components/StoreLocationModal";

export default function ProductDetails() {
  const { productId } = useParams<{ productId: string }>();
  const { addItem } = useCart();

  const [product, setProduct] = useState<ProductDetails | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);

  const [showStore, setShowStore] = useState(false);
  const [showContact, setShowContact] = useState(false);

  useEffect(() => {
    if (!productId) return;

    getProductDetails(productId).then((data) => {
      setProduct(data);
      setSelectedVariant(data.variants[0]);
    });
  }, [productId]);

  if (!product || !selectedVariant) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center text-gray-500">
        Loading jewellery details…
      </div>
    );
  }

  // ===============================
  // CTA RESOLUTION (BUSINESS DRIVEN)
  // ===============================
  // PurchaseIntent: 0 = Direct, 1 = ConfirmBeforeOrder
  const isConfirmBeforeOrder = selectedVariant.purchaseIntent === 1;
  const ctaLabel = isConfirmBeforeOrder ? "Confirm Design" : "Add to Cart";

  const handlePrimaryAction = () => {
    addItem({
      id: selectedVariant.variantId,          // dedup key = variant, not product
      name: `${product.name} (${selectedVariant.metalName} · ${selectedVariant.purityName})`,
      price: selectedVariant.finalPrice,
      quantity: 1,
      imageUrl: product.images[0] ?? "",
      meta: {
        metal: selectedVariant.metalName,
        purity: selectedVariant.purityName,
        weight: selectedVariant.weightInGrams,
        purchaseIntent: selectedVariant.purchaseIntent,
      },
    });
  };

  return (
    <section className="max-w-7xl mx-auto px-4 py-16 pb-28 space-y-24">
      {/* ===============================
          HERO
         =============================== */}
      <ProductHero
        product={product}
        selectedVariant={selectedVariant}
        onVariantChange={setSelectedVariant}
        onAddToCart={handlePrimaryAction}
      />

      {/* ===============================
          IDENTITY + DELIVERY PROMISE
         =============================== */}
      <div className="text-center -mt-16">
        <p className="text-sm text-gray-600 max-w-xl mx-auto">
          A thoughtfully crafted {product.category.toLowerCase()} designed to
          complement your everyday elegance.
        </p>

        <p className="mt-2 text-xs text-gray-500">
          Estimated delivery in 7–10 days · Final delivery confirmed at checkout
        </p>
      </div>

      {/* ===============================
          SOCIAL PROOF
         =============================== */}
      <div className="text-center -mt-6">
        <p className="text-xs text-gray-500">
          {Math.floor(12 + Math.random() * 20)} people viewed this today
        </p>
      </div>

      {/* ===============================
          ASSURANCE + TESTIMONIALS
         =============================== */}
      <AssuranceStrip />
      <ProductTestimonials />

      {/* ===============================
          STORY + PRICE
         =============================== */}
      <div className="grid md:grid-cols-3 gap-16 items-start">
        {/* Left */}
        <div className="md:col-span-2 space-y-6">
          <ProductStory
            description={product.description}
            metal={selectedVariant.metalName}
            purity={selectedVariant.purityName}
            weight={selectedVariant.weightInGrams}
            category={product.category}
          />

          <p className="text-sm text-gray-600">
            Cash on Delivery available · Order confirmed with a quick call
            before processing
          </p>
        </div>

        {/* Right */}
        <div className="md:sticky md:top-28 space-y-6">
          <PriceBreakup
            finalPrice={selectedVariant.finalPrice}
            weightInGrams={selectedVariant.weightInGrams}
            metal={selectedVariant.metalName}
            purity={selectedVariant.purityName}
          />

          <EmiStoreStrip
            price={selectedVariant.finalPrice}
            onVisitStore={() => setShowStore(true)}
          />
        </div>
      </div>

      {/* ===============================
          ACTIONS
         =============================== */}
      <ProductActions
        primaryCtaLabel={ctaLabel}
        onPrimaryAction={handlePrimaryAction}
        onVisitStore={() => setShowStore(true)}
        onTalkToExpert={() => setShowContact(true)}
      />

      {/* ===============================
          MODALS
         =============================== */}
      <ContactModal open={showContact} onClose={() => setShowContact(false)} />
      <StoreLocationModal
        open={showStore}
        onClose={() => setShowStore(false)}
      />

      {/* ===============================
          MOBILE STICKY CTA
         =============================== */}
      <MobileStickyAddToCart
        price={selectedVariant.finalPrice}
        ctaLabel={ctaLabel}
        onAddToCart={handlePrimaryAction}
      />
    </section>
  );
}
