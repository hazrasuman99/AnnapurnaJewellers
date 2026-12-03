type Props = {
  finalPrice?: number;
  weightInGrams?: number;
  metal?: string;
  purity?: string;
  gstPercent?: number;
};

export default function PriceBreakup({
  finalPrice,
  weightInGrams,
  metal = "",
  purity = "",
  gstPercent = 3,
}: Props) {
  // 🛡 HARD GUARD — prevents crashes
  if (typeof finalPrice !== "number" || typeof weightInGrams !== "number") {
    return null;
  }

  const estimatedMetalValue = finalPrice * 0.85;
  const estimatedMaking = finalPrice * 0.12;
  const gst = finalPrice * (gstPercent / 100);

  return (
    <div className="border rounded-2xl p-6 bg-[color:var(--card-bg)]">
      <h3 className="text-lg font-serif font-medium mb-4">Price Breakup</h3>

      <div className="space-y-3 text-sm text-gray-700">
        <div className="flex justify-between">
          <span>
            {metal} {purity} · {weightInGrams.toFixed(2)} g
          </span>
          <span>₹{estimatedMetalValue.toLocaleString("en-IN")}</span>
        </div>

        <div className="flex justify-between">
          <span>Making charges</span>
          <span>₹{estimatedMaking.toLocaleString("en-IN")}</span>
        </div>

        <div className="flex justify-between">
          <span>GST ({gstPercent}%)</span>
          <span>₹{gst.toLocaleString("en-IN")}</span>
        </div>

        <div className="border-t pt-3 mt-3 flex justify-between font-semibold">
          <span>Total price</span>
          <span>₹{finalPrice.toLocaleString("en-IN")}</span>
        </div>
      </div>

      <p className="mt-4 text-xs text-gray-500">
        * Price breakup shown is indicative. Final price may vary slightly based
        on metal rates at the time of billing.
      </p>
    </div>
  );
}
