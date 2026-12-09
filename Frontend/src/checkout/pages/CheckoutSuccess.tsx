import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getOrderDetails, type OrderDetailsResponse } from "../../account/services/orderApi";

const CheckoutSuccess = () => {
  const [params] = useSearchParams();
  const isPending = params.get("pending") === "true";
  const orderId = params.get("orderId");

  const [order, setOrder] = useState<OrderDetailsResponse | null>(null);
  const [loadingOrder, setLoadingOrder] = useState(!!orderId);

  useEffect(() => {
    if (!orderId) return;
    getOrderDetails(orderId)
      .then(setOrder)
      .catch(() => {/* silently ignore — page still works without it */})
      .finally(() => setLoadingOrder(false));
  }, [orderId]);

  if (isPending) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
          <svg className="h-8 w-8 text-amber-600" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>

        <h1 className="text-2xl font-semibold text-gray-900 mb-2">Design Confirmation Requested</h1>

        {order && (
          <p className="text-sm font-mono text-gray-500 mb-2">Order {order.orderNumber}</p>
        )}

        <p className="text-sm text-gray-600 mb-6">
          Your order is received. Our team will review the design and contact you within 24 hours to confirm before processing payment.
        </p>

        <div className="space-y-2 text-sm text-gray-600 mb-8">
          <p>• You will receive a call or WhatsApp message from our team</p>
          <p>• A payment link will be sent once the design is confirmed</p>
          <p>• No amount has been charged yet</p>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link to="/account/orders" className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-black">
            Track My Order
          </Link>
          <Link to="/products" className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50">
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-20">
      {/* Success icon */}
      <div className="text-center mb-8">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
          <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 className="text-2xl font-semibold text-gray-900 mb-1">Order Placed Successfully</h1>
        <p className="text-sm text-gray-500">
          Thank you for your purchase. Your jewellery is being prepared with care.
        </p>
      </div>

      {/* Order confirmation card */}
      {loadingOrder ? (
        <div className="mx-auto max-w-md rounded-2xl border border-gray-200 p-6 space-y-3 animate-pulse">
          <div className="h-4 bg-gray-100 rounded w-1/2 mx-auto" />
          <div className="h-6 bg-gray-100 rounded w-3/4 mx-auto" />
          <div className="h-4 bg-gray-100 rounded w-2/3 mx-auto" />
        </div>
      ) : order ? (
        <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 mb-8">
          <div className="text-center border-b border-gray-100 pb-4 mb-4">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Order Reference</p>
            <p className="text-xl font-mono font-bold text-gray-900">{order.orderNumber}</p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Order Total</span>
              <span className="font-semibold text-gray-900">
                ₹{order.totalAmount.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Status</span>
              <span className="rounded-full bg-blue-50 text-blue-700 px-2.5 py-0.5 text-xs font-medium">
                {order.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Estimated Delivery</span>
              <span className="font-medium text-gray-900">5–8 working days</span>
            </div>
          </div>

          {order.items && order.items.length > 0 && (
            <div className="border-t border-gray-100 mt-4 pt-4 space-y-2">
              {order.items.map((item, i) => (
                <div key={i} className="flex justify-between text-sm">
                  <span className="text-gray-700">
                    {item.productName}
                    {item.quantity > 1 && <span className="text-gray-400"> ×{item.quantity}</span>}
                  </span>
                  <span className="text-gray-500">₹{item.itemTotal.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-xs text-amber-800">
            📧 A confirmation has been sent to your registered email address.
          </div>
        </div>
      ) : (
        /* Fallback: no order data, still show useful info */
        <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-6 mb-8">
          <div className="space-y-2 text-sm text-gray-600 text-center">
            <p>• You will receive an order confirmation shortly</p>
            <p>• Estimated delivery: 5–8 working days</p>
            <p>• Our team will keep you updated at every step</p>
          </div>
        </div>
      )}

      {/* CTAs */}
      <div className="flex flex-col sm:flex-row justify-center gap-4">
        <Link to="/account/orders" className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-black text-center">
          View My Orders
        </Link>
        <Link to="/products" className="rounded-lg border border-gray-300 px-6 py-3 text-sm font-medium text-gray-900 hover:bg-gray-50 text-center">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
};

export default CheckoutSuccess;
