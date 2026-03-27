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

  const [priceMismatch, setPriceMismatch] = useState<{
    oldPrice: number;
    newPrice: number;
  } | null>(null);

  const [paymentExpiresAt, setPaymentExpiresAt] = useState<string | null>(null);

  const selectedAddressId = "00000000-0000-0000-0000-000000000001";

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
          Let’s confirm your design
        </h1>

        <p className="text-gray-600 mb-8">
          One or more items require design confirmation before checkout.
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
    shippingAddressId: selectedAddressId,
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

    console.log("Backend returned:", paymentOrder);

    const options = {
      key: paymentOrder.razorpayKey,
      amount: paymentOrder.amount,
      currency: paymentOrder.currency,
      order_id: paymentOrder.orderId,

      method: {
        upi: method === "UPI",
        card: method === "Card",
        netbanking: method === "NetBanking",
      },

      handler: async (response: any) => {
        console.log("Razorpay response:", response);
        await verifyPayment({
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
          paymentMethod: method,
          orderId: orderId,
        });

        clearCart();
        navigate(`/order/${orderId}`);
      },
    };

    const razorpay = new (window as any).Razorpay(options);
    razorpay.open();
  };

  const handlePlaceOrder = async () => {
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
        navigate(`/order/${order.orderId}`);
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

        <AddressSelector />

        <PaymentMethodSelector
          value={paymentMethod}
          onChange={setPaymentMethod}
        />

        {paymentExpiresAt && <PaymentCountdown expiresAt={paymentExpiresAt} />}

        <button
          disabled={loading}
          onClick={handlePlaceOrder}
          className="mt-6 w-full bg-gray-900 text-white py-4 rounded"
        >
          {loading ? "Processing..." : `Pay ₹${total.toLocaleString("en-IN")}`}
        </button>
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
