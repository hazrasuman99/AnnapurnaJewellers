import { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import {
  getProductDetails,
  getLivePrice,
  getPriceBreakdown,
  type ProductDetails,
  type ProductVariant,
} from "../services/productApi";
import { useCart } from "../cart/contexts/CartContext";
import { addToWishlist, removeFromWishlist, getWishlist, WISHLIST_CHANGED_EVENT } from "../services/wishlistApi";

import ProductHero from "../products/components/ProductHero";
import AssuranceStrip from "../products/components/AssuranceStrip";
import ProductStory from "../products/components/ProductStory";
import ProductActions from "../products/components/ProductActions";
import PriceBreakup from "../products/components/PriceBreakup";
import MobileStickyAddToCart from "../products/components/MobileStickyAddToCart";
import EmiStoreStrip from "../products/components/EmiStoreStrip";
import ProductTestimonials from "../products/components/ProductTestimonials";
import DiamondSpecTable from "../products/components/DiamondSpecTable";
import GemstoneSpecTable from "../products/components/GemstoneSpecTable";
import HallmarkBadge from "../products/components/HallmarkBadge";
import StockIndicator from "../products/components/StockIndicator";
import ReviewsSummaryWidget from "../products/components/ReviewsSummaryWidget";
import QnAAccordion from "../products/components/QnAAccordion";
import RecommendedProducts from "../products/components/RecommendedProducts";

import ContactModal from "../components/ContactModal";
import StoreLocationModal from "../components/StoreLocationModal";

import { useAuth } from "../contexts/AuthContext";

export default function ProductDetailsPage() {
  const { productId } = useParams<{ productId: string }>();
  const { isAuthenticated } = useAuth();

  // Opening another product (e.g. from "You may also like") starts at the top of the page
  useEffect(() => { window.scrollTo({ top: 0, behavior: "instant" }); }, [productId]);
  const { addItem } = useCart();

  const [product, setProduct] = useState<ProductDetails | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [livePrice, setLivePrice] = useState<number | null>(null);
  const [livePriceLoading, setLivePriceLoading] = useState(false);

  const [showStore, setShowStore] = useState(false);
  const [showContact, setShowContact] = useState(false);

  // Wishlist state
  const [wishlistItemId, setWishlistItemId] = useState<string | null>(null);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const isWishlisted = !!wishlistItemId;

  // Load product
  useEffect(() => {
    if (!productId) return;
    getProductDetails(productId).then((data) => {
      setProduct(data);
      setSelectedVariant(data.variants[0]);
    });
  }, [productId]);

  // Re-check when the wishlist changes elsewhere (e.g. the guest list merging in after sign-in)
  const [wishlistTick, setWishlistTick] = useState(0);
  useEffect(() => {
    const bump = () => setWishlistTick((n) => n + 1);
    window.addEventListener(WISHLIST_CHANGED_EVENT, bump);
    return () => window.removeEventListener(WISHLIST_CHANGED_EVENT, bump);
  }, []);

  // Check if current variant is in wishlist
  useEffect(() => {
    if (!productId || !selectedVariant) return;
    // Guests' wishlist is on this device; signed-in shoppers' is on the server
    getWishlist(isAuthenticated)
      .then((items) => {
        const match = items.find(
          (i) => i.productId === productId && i.variantId === selectedVariant.variantId
        );
        setWishlistItemId(match?.id ?? null);
      })
      .catch(() => setWishlistItemId(null));
  }, [productId, selectedVariant, isAuthenticated, wishlistTick]);

  // Fetch live price when variant changes
  const fetchLivePrice = useCallback(
    async (variant: ProductVariant) => {
      if (!productId) return;
      setLivePriceLoading(true);
      try {
        const { finalPrice } = await getLivePrice(productId, variant.variantId);
        setLivePrice(finalPrice);
      } catch {
        setLivePrice(null);
      } finally {
        setLivePriceLoading(false);
      }
    },
    [productId]
  );

  const handleVariantChange = (variant: ProductVariant) => {
    setSelectedVariant(variant);
    fetchLivePrice(variant);
  };

  const handleWishlistToggle = async () => {
    if (!product || !selectedVariant) return;
    setWishlistLoading(true);
    try {
      if (isWishlisted && wishlistItemId) {
        await removeFromWishlist(isAuthenticated, wishlistItemId);
        setWishlistItemId(null);
      } else {
        const newId = await addToWishlist(isAuthenticated, {
          productId: product.productId,
          variantId: selectedVariant.variantId,
          productName: product.name,
          imageUrl: product.images[0] ?? null,
        });
        setWishlistItemId(newId);
      }
    } catch {
      // silent
    } finally {
      setWishlistLoading(false);
    }
  };

  if (!product || !selectedVariant) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center text-gray-500">
        Loading jewellery details…
      </div>
    );
  }

  const effectivePrice = livePrice ?? selectedVariant.finalPrice;
  const isConfirmBeforeOrder = selectedVariant.purchaseIntent === 1;
  const ctaLabel = isConfirmBeforeOrder ? "Confirm Design" : "Add to Cart";

  const handlePrimaryAction = async () => {
    // PRD FR-13-05: keep the 3% / 5% GST split with the cart item
    let gst: { metal: number; making: number } | undefined;
    try {
      const b = await getPriceBreakdown(product.productId, selectedVariant.variantId);
      gst = { metal: b.gstMetal, making: b.gstMaking };
    } catch {
      gst = undefined; // summary falls back safely
    }

    addItem({
      id: selectedVariant.variantId,
      name: `${product.name} (${selectedVariant.metalName} · ${selectedVariant.purityName})`,
      price: effectivePrice,
      quantity: 1,
      imageUrl: product.images[0] ?? "",
      gst,
      meta: {
        metal: selectedVariant.metalName,
        purity: selectedVariant.purityName,
        weight: selectedVariant.weightInGrams,
        purchaseIntent: selectedVariant.purchaseIntent,
      },
    });
  };

  return (
    <section className="max-w-7xl mx-auto px-4 py-16 pb-28 space-y-16">
      {/* HERO */}
      <ProductHero
        product={product}
        selectedVariant={{ ...selectedVariant, finalPrice: effectivePrice }}
        onVariantChange={handleVariantChange}
        onAddToCart={handlePrimaryAction}
      />

      {/* HALLMARK + STOCK + WISHLIST ROW */}
      <div className="flex flex-wrap items-center gap-3 -mt-8">
        {selectedVariant.isHallmarked && selectedVariant.huid && (
          <HallmarkBadge
            huid={selectedVariant.huid}
            purityName={selectedVariant.purityName}
          />
        )}
        <StockIndicator
          availableQuantity={selectedVariant.availableQuantity}
          isMadeToOrder={selectedVariant.isMadeToOrder}
          lowStockThreshold={selectedVariant.lowStockThreshold}
        />
        <button
          onClick={handleWishlistToggle}
          disabled={wishlistLoading}
          className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors
            ${isWishlisted
              ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
              : "border-gray-200 bg-white text-gray-600 hover:border-rose-200 hover:text-rose-600"
            }`}
        >
          <svg
            className={`h-3.5 w-3.5 ${isWishlisted ? "fill-rose-500 text-rose-500" : "fill-none text-current"}`}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
            />
          </svg>
          {isWishlisted ? "Wishlisted" : "Add to Wishlist"}
        </button>
      </div>

      {/* IDENTITY */}
      <div className="text-center -mt-8">
        <p className="text-sm text-gray-600 max-w-xl mx-auto">
          A thoughtfully crafted {product.category.toLowerCase()} designed to
          complement your everyday elegance.
        </p>
        <p className="mt-2 text-xs text-gray-500">
          Estimated delivery in 7–10 days · Final delivery confirmed at checkout
        </p>
        {livePriceLoading && (
          <p className="mt-1 text-xs text-amber-600 animate-pulse">
            Fetching today's gold rate…
          </p>
        )}
      </div>

      {/* ASSURANCE */}
      <AssuranceStrip />
      <ProductTestimonials />

      {/* STONE SPECS */}
      {(selectedVariant.diamonds?.length > 0 || selectedVariant.gemstones?.length > 0) && (
        <div className="space-y-6">
          <h2 className="text-base font-semibold text-gray-800">Stone Details</h2>
          <DiamondSpecTable diamonds={selectedVariant.diamonds} />
          <GemstoneSpecTable gemstones={selectedVariant.gemstones} />
        </div>
      )}

      {/* STORY + PRICE */}
      <div className="grid md:grid-cols-3 gap-16 items-start">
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

        <div className="md:sticky md:top-28 space-y-6">
          <PriceBreakup
            finalPrice={effectivePrice}
            weightInGrams={selectedVariant.weightInGrams}
            metal={selectedVariant.metalName}
            purity={selectedVariant.purityName}
          />
          <EmiStoreStrip
            price={effectivePrice}
            onVisitStore={() => setShowStore(true)}
          />
        </div>
      </div>

      {/* ACTIONS */}
      <ProductActions
        primaryCtaLabel={ctaLabel}
        onPrimaryAction={handlePrimaryAction}
        onVisitStore={() => setShowStore(true)}
        onTalkToExpert={() => setShowContact(true)}
      />

      {/* REVIEWS */}
      <ReviewsSummaryWidget productId={product.productId} />

      {/* Q&A */}
      <QnAAccordion productId={product.productId} />

      {/* RECOMMENDATIONS */}
      <RecommendedProducts productId={product.productId} />

      {/* MODALS */}
      <ContactModal open={showContact} onClose={() => setShowContact(false)} />
      <StoreLocationModal open={showStore} onClose={() => setShowStore(false)} />

      {/* MOBILE STICKY */}
      <MobileStickyAddToCart
        price={effectivePrice}
        ctaLabel={ctaLabel}
        onAddToCart={handlePrimaryAction}
      />
    </section>
  );
}
