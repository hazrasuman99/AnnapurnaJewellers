import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../utils/axios";

import OrderTimeline from "../../orders/components/OrderTimeline";
import DeliveryPromise from "../../orders/components/DeliveryPromise";
import PaymentRetryCard from "../components/PaymentRetryCard";
import PaymentCountdown from "../../components/PaymentCountdown";

type OrderDetailsResponse = {
  orderId: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  paymentExpiresAt?: string;

  deliveryPromise?: {
    from: string;
    to: string;
    basis: string;
  };

  items: {
    productName: string;
    quantity: number;
    itemTotal: number;
  }[];

  shippingAddress: {
    name: string;
    line1: string;
    city: string;
    pincode: string;
  };
};

const OrderDetails = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<OrderDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!orderId) return;

    api
      .get<OrderDetailsResponse>(`/orders/${orderId}`)
      .then((res) => setOrder(res.data))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return <p className="text-sm text-gray-600">Loading order details…</p>;
  }

  if (!order) {
    return (
      <p className="text-sm text-gray-600">Order not found or access denied.</p>
    );
  }

  const isPendingConfirmation = order.status === "PendingConfirmation";
  const showPaymentActions = order.status === "PaymentPending";
  const showPaymentRetry =
    order.status === "PaymentPending" || order.status === "PaymentFailed";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 space-y-3">
        <h1 className="text-2xl font-semibold">Order #{order.orderNumber}</h1>

        {/* 🟡 PENDING CONFIRMATION MESSAGE */}
        {isPendingConfirmation && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start gap-3">
              <span className="text-2xl">💍</span>

              <div>
                <h3 className="text-sm font-semibold text-amber-900">
                  Design confirmation in progress
                </h3>

                <p className="mt-1 text-sm text-amber-800">
                  This jewellery piece requires a quick design confirmation
                  before payment. Our jewellery expert is reviewing the details
                  and will contact you shortly if needed.
                </p>

                <p className="mt-2 text-xs text-amber-700">
                  Payment will be enabled once the design is confirmed.
                </p>
              </div>
            </div>
          </div>
        )}

        {order.status === "PendingCODConfirmation" && (
          <div className="rounded-lg border bg-yellow-50 p-4 text-sm text-yellow-800">
            <b>Order awaiting confirmation</b>
            <p className="mt-1">
              Our team will contact you during store hours to confirm this COD
              order.
            </p>
          </div>
        )}

        {showPaymentActions && order.paymentExpiresAt && (
          <PaymentCountdown expiresAt={order.paymentExpiresAt} />
        )}

        {/* PAYMENT RETRY */}
        {showPaymentRetry && (
          <PaymentRetryCard
            orderId={order.orderId}
            createdAt={order.createdAt}
            amount={order.totalAmount}
          />
        )}
      </div>

      <div className="grid gap-10 md:grid-cols-3">
        {/* ================= LEFT ================= */}
        <div className="md:col-span-2 space-y-6">
          {/* Order Timeline */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">
              Order Progress
            </h2>
            <OrderTimeline status={order.status} />
          </div>

          {/* Items */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">
              Items in this order
            </h2>

            <div className="space-y-4">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-sm">
                  <div>
                    <p className="font-medium text-gray-900">
                      {item.productName}
                    </p>
                    <p className="text-gray-600">Quantity: {item.quantity}</p>
                  </div>

                  <div className="font-medium text-gray-900">
                    ₹{item.itemTotal.toLocaleString("en-IN")}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ================= RIGHT ================= */}
        <div className="md:sticky md:top-28 h-fit space-y-4">
          {/* Payment Summary */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-4">
              Payment Summary
            </h2>

            <div className="flex justify-between text-sm text-gray-700">
              <span>Total Amount</span>
              <span>₹{order.totalAmount.toLocaleString("en-IN")}</span>
            </div>
          </div>

          {/* Delivery Promise */}
          {order.deliveryPromise && (
            <div className="rounded-lg border border-gray-200 bg-white p-5">
              <DeliveryPromise
                from={order.deliveryPromise.from}
                to={order.deliveryPromise.to}
                basis={order.deliveryPromise.basis}
              />
            </div>
          )}

          {/* Delivery Address */}
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <h2 className="text-base font-semibold text-gray-900 mb-2">
              Delivery Address
            </h2>

            <p className="text-sm text-gray-600 leading-relaxed">
              {order.shippingAddress.name}
              <br />
              {order.shippingAddress.line1}
              <br />
              {order.shippingAddress.city} – {order.shippingAddress.pincode}
            </p>
          </div>

          {/* Back */}
          <Link
            to="/account/orders"
            className="
              block
              text-center
              rounded-lg
              border
              border-gray-300
              px-6 py-3
              text-sm
              font-medium
              text-gray-900
              hover:bg-gray-50
            "
          >
            Back to My Orders
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
