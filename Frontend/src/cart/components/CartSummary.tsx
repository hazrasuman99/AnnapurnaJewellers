import { useState } from "react";
import { CartItem } from "../types/cart";
import { applyCoupon, type CouponResult } from "../../services/couponApi";
import { summariseCartGst } from "../utils/gst";

interface Props {
  items: CartItem[];
  onCouponApplied?: (discount: number, code: string) => void;
  onCouponRemoved?: () => void;
  appliedCoupon?: { code: string; discountAmount: number } | null;
}

const CartSummary = ({
  items,
  onCouponApplied,
  onCouponRemoved,
  appliedCoupon,
}: Props) => {
  // Prices include GST; split per PRD FR-13-05 (3% metal + wastage, 5% making)
  const { subtotalInclGst, basePrice, gstMetal, gstMaking } = summariseCartGst(items);

  const couponDiscount = appliedCoupon?.discountAmount ?? 0;
  const finalTotal = subtotalInclGst - couponDiscount;

  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponSuccess, setCouponSuccess] = useState<CouponResult | null>(null);

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const result = await applyCoupon(couponCode.trim().toUpperCase(), subtotalInclGst);
      setCouponSuccess(result);
      onCouponApplied?.(result.discountAmount, result.code);
    } catch (e: any) {
      setCouponError(e?.response?.data?.message ?? "Invalid or expired coupon code");
      setCouponSuccess(null);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode("");
    setCouponSuccess(null);
    setCouponError(null);
    onCouponRemoved?.();
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6 text-sm">
      <h2 className="mb-4 text-base font-semibold text-gray-900">Order Summary</h2>

      {/* GST Breakdown */}
      <div className="space-y-3">
        <div className="flex justify-between text-gray-600">
          <span>Base price (excl. GST)</span>
          <span>₹{basePrice.toLocaleString("en-IN")}</span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>GST @ 3% (Metal + Wastage)</span>
          <span>₹{gstMetal.toLocaleString("en-IN")}</span>
        </div>
        {gstMaking > 0 && (
          <div className="flex justify-between text-gray-600">
            <span>GST @ 5% (Making Charges)</span>
            <span>₹{gstMaking.toLocaleString("en-IN")}</span>
          </div>
        )}
        <div className="flex justify-between text-gray-600">
          <span>Shipping</span>
          <span className="text-gray-500">Calculated at checkout</span>
        </div>
        {couponDiscount > 0 && (
          <div className="flex justify-between text-green-700 font-medium">
            <span>Coupon ({appliedCoupon?.code})</span>
            <span>−₹{couponDiscount.toLocaleString("en-IN")}</span>
          </div>
        )}
      </div>

      <div className="my-4 border-t border-gray-200" />

      <div className="flex justify-between text-base font-semibold text-gray-900">
        <span>Total (incl. GST)</span>
        <span>₹{finalTotal.toLocaleString("en-IN")}</span>
      </div>

      {/* Coupon Input */}
      <div className="mt-5">
        {!couponSuccess && !appliedCoupon ? (
          <>
            <label className="block text-xs text-gray-600 mb-1.5 font-medium">
              Have a coupon code?
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                placeholder="ENTER CODE"
                className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-xs uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <button
                onClick={handleApplyCoupon}
                disabled={couponLoading || !couponCode.trim()}
                className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition-colors"
              >
                {couponLoading ? "…" : "Apply"}
              </button>
            </div>
            {couponError && (
              <p className="mt-1.5 text-xs text-red-600">{couponError}</p>
            )}
          </>
        ) : (
          <div className="flex items-center justify-between rounded-lg bg-green-50 border border-green-200 px-3 py-2">
            <div>
              <p className="text-xs font-semibold text-green-800">
                ✓ {appliedCoupon?.code ?? couponSuccess?.code} applied
              </p>
              <p className="text-xs text-green-700">
                You save ₹{(couponDiscount || couponSuccess?.discountAmount || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <button
              onClick={handleRemoveCoupon}
              className="text-xs text-gray-500 hover:text-red-600 transition-colors"
            >
              Remove
            </button>
          </div>
        )}
      </div>

      <p className="mt-3 text-xs text-gray-500">
        EMI options available at checkout
      </p>
    </div>
  );
};

export default CartSummary;
