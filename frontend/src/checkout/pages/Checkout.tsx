import { useState } from "react";
import { useNavigate } from "react-router-dom";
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

const Checkout = () => {
  const { items, clearCart, hasConfirmBeforeOrderItem } = useCart();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] =
    useState<CheckoutPaymentMethod>("UPI");

  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  const [priceMismatch, setPriceMismatch] = useState<{
    oldPrice: number;
    newPrice: number;
  } | null>(null);

  const [paymentExpiresAt, setPaymentExpiresAt] = useState<string | null>(null);

  // ===============================
  // EMPTY CART
  // ===============================
  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p>Your bag is empty</p>
      </div>
    );
  }

  // ===============================
  // 🔒 CONFIRM-BEFORE-ORDER BLOCK
  // ===============================
  if (hasConfirmBeforeOrderItem) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="text-2xl font-semibold mb-4">
          Let's confirm your design
        </h1>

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

  // ===============================
  // NORMAL CHECKOUT FLOW
  // ===============================
  const total = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const buildPayload = (overridePrice?: number) => ({
    shippingAddressId: selectedAddressId!,
    billingAddressId: selectedAddressId!,
    paymentMethod: paymentMethod === "COD" ? "COD" : undefined,
    items: items.map((i) => ({
      productId: i.id,
      quantity: i.quantity,
      clientUnitPrice: overridePrice ?? i.price,
    })),
  });

  const openRazorpayCheckout = async (
    orderId: string,
    amount: number,
    method: OnlinePaymentMethod,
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
          orderId: orderId,
        });

        clearCart();
        navigate(`/checkout/success?orderId=${orderId}`);
      },

      modal: {
        ondismiss: () => {
          navigate(`/checkout/failure?orderId=${orderId}`);
        },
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

      // ===============================
      // 🟢 COD FLOW — STOP HERE
      // ===============================
      if (paymentMethod === "COD") {
        clearCart();
        navigate(`/checkout/success?orderId=${order.orderId}`);
        return;
      }

      // ===============================
      // 🟢 PENDING CONFIRMATION (high value item)
      // ===============================
      if (order.requiresConfirmation) {
        clearCart();
        navigate(`/checkout/success?orderId=${order.orderId}&pending=true`);
        return;
      }

      // ===============================
      // 🟢 ONLINE PAYMENT FLOW
      // ===============================
      const onlineMethod = paymentMethod as OnlinePaymentMethod;
      setPaymentExpiresAt(order.paymentExpiresAt);
      await openRazorpayCheckout(order.orderId, order.amount, onlineMethod);
    } catch (e: any) {
      if (e?.error === "PRICE_CHANGED") {
        setPriceMismatch({
          oldPrice: e.oldPrice,
          newPrice: e.newPrice,
        });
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
      <div className="mx-auto max-w-6xl px-4 py-10">
        <h1 className="text-2xl font-semibold mb-6">Secure Checkout</h1>

        {/* Order Summary */}
        <div className="mb-6 rounded-lg border bg-white p-6">
          <h2 className="mb-4 text-sm font-semibold text-gray-700">Order Summary</h2>
          <div className="space-y-3">
            {items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span className="text-gray-700">{item.name} × {item.quantity}</span>
                <span className="font-medium">
                  ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                </span>
              </div>
            ))}
            <div className="border-t pt-3 flex justify-between font-semibold">
              <span>Total (incl. 3% GST)</span>
              <span>₹{total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        <AddressSelector
          selectedId={selectedAddressId}
          onSelect={setSelectedAddressId}
        />

        <PaymentMethodSelector
          value={paymentMethod}
          onChange={setPaymentMethod}
        />

        {paymentExpiresAt && <PaymentCountdown expiresAt={paymentExpiresAt} />}

        <button
          disabled={loading || !selectedAddressId}
          onClick={handlePlaceOrder}
          className="
            mt-6 w-full rounded-lg bg-gray-900 text-white py-4
            font-medium text-sm tracking-wide
            hover:bg-black transition
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          {loading
            ? "Processing…"
            : paymentMethod === "COD"
            ? `Place Order · ₹${total.toLocaleString("en-IN")}`
            : `Pay ₹${total.toLocaleString("en-IN")}`
          }
        </button>

        <p className="text-xs text-gray-500 text-center mt-3">
          Payments secured by Razorpay · BIS certified jewellery
        </p>
      </div>

      <MobilePayBar total={total} loading={loading} onPay={handlePlaceOrder} />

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
