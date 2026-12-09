import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AddressSelector from "../../cart/components/AddressSelector";
import PaymentMethodSelector from "../components/PaymentMethodSelector";
import { placeOrder, validatePrice } from "../../cart/services/cartApi";
import {
  CheckoutPaymentMethod,
  OnlinePaymentMethod,
} from "../../account/types/payment";
import { useCart } from "../../cart/contexts/CartContext";
import MobilePayBar from "../components/MobilePayBar";
import PriceChangedModal from "../components/PriceChangedModal";
import PaymentCountdown from "../../components/PaymentCountdown";
import { createPaymentOrder, verifyPayment } from "../services/paymentApi";
import { loadRazorpay } from "../utils/razorpay";
import { getLoyaltyPoints, type LoyaltyPoints } from "../../services/loyaltyApi";
import { summariseCartGst } from "../../cart/utils/gst";


const Checkout = () => {
  const { items, clearCart, hasConfirmBeforeOrderItem, loading: bagLoading } = useCart();
  const navigate = useNavigate();
  const location = useLocation();

  // Coupon passed through cart → checkout via router state
  const passedCoupon = (location.state as any)?.coupon as
    | { code: string; discountAmount: number }
    | null
    | undefined;

  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("UPI");
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [priceMismatch, setPriceMismatch] = useState<{
    oldPrice: number;
    newPrice: number;
  } | null>(null);
  const [paymentExpiresAt, setPaymentExpiresAt] = useState<string | null>(null);

  // Loyalty points
  const [loyalty, setLoyalty] = useState<LoyaltyPoints | null>(null);
  const [redeemPoints, setRedeemPoints] = useState(false);

  // WhatsApp opt-in
  const [whatsappOptIn, setWhatsappOptIn] = useState(true);

  useEffect(() => {
    getLoyaltyPoints()
      .then(setLoyalty)
      .catch(() => setLoyalty(null));
  }, []);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p>{bagLoading ? "Loading your bag…" : "Your bag is empty"}</p>
      </div>
    );
  }

  if (hasConfirmBeforeOrderItem) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold mb-4">Let's confirm your design</h1>
        <p className="text-gray-600 mb-8">
          One or more items require design confirmation before checkout.
          Our team will reach out to finalise your design.
        </p>
        <div className="flex gap-4 justify-center">
          <button
            onClick={() => navigate("/contact")}
            className="bg-gray-900 text-white px-6 py-3 rounded-lg"
          >
            Talk to Jewellery Expert
          </button>
          <button
            onClick={() => navigate("/stores")}
            className="border px-6 py-3 rounded-lg"
          >
            Visit Store
          </button>
        </div>
      </div>
    );
  }

  // ── Price calculations ───────────────────────────────────────────────────────
  // Prices include GST; split per PRD FR-13-05 (3% metal + wastage, 5% making)
  const { subtotalInclGst, basePrice, gstMetal, gstMaking } = summariseCartGst(items);
  const couponDiscount = passedCoupon?.discountAmount ?? 0;
  const loyaltyDiscount =
    redeemPoints && loyalty
      ? Math.min(loyalty.maxRedeemableValue, subtotalInclGst - couponDiscount)
      : 0;
  const total = subtotalInclGst - couponDiscount - loyaltyDiscount;

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const buildPayload = (overridePrice?: number) => ({
    shippingAddressId: selectedAddressId!,
    billingAddressId: selectedAddressId!,
    paymentMethod: paymentMethod === "COD" ? "COD" : undefined,
    couponCode: passedCoupon?.code,
    redeemLoyaltyPoints: redeemPoints,
    whatsappOptIn,
    items: items.map((i) => ({
      productId: i.id,
      quantity: i.quantity,
      clientUnitPrice: overridePrice ?? i.price,
    })),
  });

  const openRazorpayCheckout = async (
    orderId: string,
    amount: number,
    method: OnlinePaymentMethod
  ) => {
    const loaded = await loadRazorpay();
    if (!loaded) {
      alert("Failed to load payment gateway");
      return;
    }
    const paymentOrder = await createPaymentOrder(amount, method);
    const options = {
      key: paymentOrder.razorpayKey,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency,
      order_id: paymentOrder.orderId,
      name: "Annapurna Jewellers",
      description: "Jewellery Purchase",
      method: {
        upi: method === "UPI",
        card: method === "Card",
        netbanking: method === "NetBanking",
      },
      handler: async (response: any) => {
        await verifyPayment({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
          paymentMethod: method,
          orderId,
        });
        clearCart();
        navigate(`/checkout/success?orderId=${orderId}`);
      },
      modal: {
        ondismiss: () => navigate(`/checkout/failure?orderId=${orderId}`),
      },
    };
    const razorpay = new (window as any).Razorpay(options);
    razorpay.open();
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      alert("Please select a delivery address");
      return;
    }
    try {
      setLoading(true);
      const payload = buildPayload();
      await validatePrice({ items: payload.items });
      const order = await placeOrder(payload);

      if (paymentMethod === "COD") {
        clearCart();
        navigate(`/checkout/success?orderId=${order.orderId}`);
        return;
      }
      if (order.requiresConfirmation) {
        clearCart();
        navigate(`/checkout/success?orderId=${order.orderId}&pending=true`);
        return;
      }

      const onlineMethod = paymentMethod as OnlinePaymentMethod;
      setPaymentExpiresAt(order.paymentExpiresAt);
      await openRazorpayCheckout(order.orderId, order.amount, onlineMethod);
    } catch (e: any) {
      if (e?.error === "PRICE_CHANGED") {
        setPriceMismatch({ oldPrice: e.oldPrice, newPrice: e.newPrice });
        return;
      }
      alert("Unable to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRetryConfirm = async () => {
    if (!priceMismatch) return;
    try {
      setLoading(true);
      const payload = buildPayload(priceMismatch.newPrice);
      await validatePrice({ items: payload.items });
      const order = await placeOrder(payload);
      const onlineMethod = paymentMethod as OnlinePaymentMethod;
      await openRazorpayCheckout(order.orderId, order.amount, onlineMethod);
    } finally {
      setLoading(false);
      setPriceMismatch(null);
    }
  };

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-4 md:py-10 pb-28 md:pb-10">
        <h1 className="hidden md:block text-2xl font-semibold mb-6">Secure Checkout</h1>

        {/* Order Summary with GST Breakdown */}
        <div className="mb-6 rounded-lg border bg-white p-4 md:p-6">
          <h2 className="mb-4 text-sm font-semibold text-gray-700">Order Summary</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-700">
                  {item.name} × {item.quantity}
                </span>
                <span className="font-medium">
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </span>
              </div>
            ))}

            <div className="border-t border-dashed border-gray-100 pt-3 space-y-2 text-sm text-gray-600">
              <div className="flex justify-between">
                <span>Base (excl. GST)</span>
                <span>₹{basePrice.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span>GST @ 3% (Metal + Wastage)</span>
                <span>₹{gstMetal.toLocaleString("en-IN")}</span>
              </div>
              {gstMaking > 0 && (
                <div className="flex justify-between">
                  <span>GST @ 5% (Making Charges)</span>
                  <span>₹{gstMaking.toLocaleString("en-IN")}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-green-700 font-medium">
                  <span>Coupon ({passedCoupon?.code})</span>
                  <span>−₹{couponDiscount.toLocaleString("en-IN")}</span>
                </div>
              )}
              {loyaltyDiscount > 0 && (
                <div className="flex justify-between text-amber-700 font-medium">
                  <span>Loyalty points redeemed</span>
                  <span>−₹{loyaltyDiscount.toLocaleString("en-IN")}</span>
                </div>
              )}
            </div>

            <div className="border-t pt-3 flex justify-between font-semibold text-sm">
              <span>Total payable</span>
              <span>₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Loyalty Points Redemption */}
        {loyalty && loyalty.availablePoints > 0 && (
          <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  🎁 Loyalty Points Balance
                </p>
                <p className="text-xs text-amber-800 mt-0.5">
                  You have {loyalty.availablePoints.toLocaleString("en-IN")} points
                  worth ₹{loyalty.pointsValue.toLocaleString("en-IN")}.
                  {" "}Max redeemable: ₹{loyalty.maxRedeemableValue.toLocaleString("en-IN")} on this order.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={redeemPoints}
                  onChange={(e) => setRedeemPoints(e.target.checked)}
                />
                <div className="w-10 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600" />
              </label>
            </div>
          </div>
        )}

        <AddressSelector
          selectedId={selectedAddressId}
          onSelect={setSelectedAddressId}
        />

        <PaymentMethodSelector
          value={paymentMethod}
          onChange={setPaymentMethod}
        />

        {/* WhatsApp opt-in */}
        <div className="mt-4 mb-2 flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3">
          <svg className="h-5 w-5 text-green-600 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          <label className="flex-1 text-sm text-green-900 cursor-pointer">
            Send order updates & tracking on WhatsApp
          </label>
          <input
            type="checkbox"
            checked={whatsappOptIn}
            onChange={(e) => setWhatsappOptIn(e.target.checked)}
            className="h-4 w-4 rounded border-green-300 text-green-600 focus:ring-green-500"
          />
        </div>

        {paymentExpiresAt && <PaymentCountdown expiresAt={paymentExpiresAt} />}

        <button
          disabled={loading || !selectedAddressId}
          onClick={handlePlaceOrder}
          className="mt-4 w-full rounded-lg bg-gray-900 text-white py-4 font-medium text-sm tracking-wide hover:bg-black transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading
            ? "Processing…"
            : paymentMethod === "COD"
            ? `Place Order · ₹${total.toLocaleString("en-IN")}`
            : `Pay ₹${total.toLocaleString("en-IN")}`}
        </button>

        <p className="text-xs text-gray-500 text-center mt-3">
          Payments secured by Razorpay · BIS certified jewellery
        </p>
      </div>

      <MobilePayBar total={total} loading={loading} onPay={handlePlaceOrder} disabled={!selectedAddressId} disabledHint="Choose a delivery address" cod={paymentMethod === "COD"} />

      <PriceChangedModal
        open={!!priceMismatch}
        oldPrice={priceMismatch?.oldPrice || 0}
        newPrice={priceMismatch?.newPrice || 0}
        onCancel={() => navigate("/cart")}
        onConfirm={handleRetryConfirm}
      />
    </>
  );
};

export default Checkout;
