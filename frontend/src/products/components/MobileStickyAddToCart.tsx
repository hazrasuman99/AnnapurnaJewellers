import { useAnimatedNumber } from "../hooks/useAnimatedNumber";

type Props = {
  price: number;
  onAddToCart: () => void;
  ctaLabel?: string;
};

export default function MobileStickyAddToCart({
  price,
  onAddToCart,
  ctaLabel = "Proceed",
}: Props) {
  const { displayValue, animating } = useAnimatedNumber(price);

  const handleClick = () => {
    if (typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(10);
    }
    onAddToCart();
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t px-4 py-3 md:hidden">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500">Price</p>
          <p
            className={`text-lg font-semibold text-gray-900 transition-all duration-300 ${
              animating
                ? "opacity-0 translate-y-1"
                : "opacity-100 translate-y-0"
            }`}
          >
            ₹{displayValue.toLocaleString("en-IN")}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClick}
          className="
            bg-gray-900 text-white px-6 py-3
            rounded-lg font-medium
            active:scale-[0.98] transition
          "
        >
          {ctaLabel}
        </button>
      </div>

      <p className="mt-1 text-xs text-center text-gray-500">
        We’ll confirm details before processing
      </p>
    </div>
  );
}
