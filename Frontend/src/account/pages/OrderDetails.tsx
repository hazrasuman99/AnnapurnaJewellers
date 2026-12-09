import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../../utils/axios";
import OrderTimeline from "../../orders/components/OrderTimeline";
import DeliveryPromise from "../../orders/components/DeliveryPromise";
import PaymentRetryCard from "../components/PaymentRetryCard";
import ShipmentTrackingTimeline from "../../orders/components/ShipmentTrackingTimeline";

// ─── Types ───────────────────────────────────────────────────────────────────

type AddressSnapshot = {
  recipientName: string;
  recipientPhone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

type OrderItem = {
  productId: string;
  productName: string;
  jewelleryType: string;
  metalType: string;
  metalWeight: number;
  metalRate: number;
  makingCharge: number;
  hsnCode: string;
  quantity: number;
  itemTotal: number;
};

type OrderDetailsResponse = {
  orderId: string;
  orderNumber: string;
  status: string;
  subTotal: number;
  taxAmount: number;
  gstMetal?: number;   // 3% on metal + wastage
  gstMaking?: number;  // 5% on making charges
  discountAmount: number;
  totalAmount: number;
  createdAt: string;
  paymentExpiresAt?: string;
  items: OrderItem[];
  shippingAddress: AddressSnapshot;
  billingAddress: AddressSnapshot;
  deliveryPromise?: {
    from: string;
    to: string;
    basis: string;
  };
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

const STATUS_LABEL: Record<string, string> = {
  Created: "Created",
  PaymentPending: "Payment Pending",
  Paid: "Paid",
  Processing: "Processing",
  Shipped: "Shipped",
  Delivered: "Delivered",
  Cancelled: "Cancelled",
  PendingConfirmation: "Awaiting Design Confirmation",
  PendingCODConfirmation: "Awaiting COD Confirmation",
  PaymentFailed: "Payment Failed",
  Refunded: "Refunded",
};

const STATUS_COLOUR: Record<string, string> = {
  Paid: "text-green-700 bg-green-50 border-green-200",
  Delivered: "text-green-700 bg-green-50 border-green-200",
  Shipped: "text-blue-700 bg-blue-50 border-blue-200",
  Processing: "text-blue-700 bg-blue-50 border-blue-200",
  PaymentPending: "text-amber-700 bg-amber-50 border-amber-200",
  PendingConfirmation: "text-amber-700 bg-amber-50 border-amber-200",
  PendingCODConfirmation: "text-amber-700 bg-amber-50 border-amber-200",
  Cancelled: "text-red-700 bg-red-50 border-red-200",
  PaymentFailed: "text-red-700 bg-red-50 border-red-200",
  Refunded: "text-gray-700 bg-gray-100 border-gray-200",
};

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

function AddressBlock({
  title,
  addr,
}: {
  title: string;
  addr: AddressSnapshot;
}) {
  const line2 = addr.addressLine2 ? `, ${addr.addressLine2}` : "";
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {title}
      </p>
      <p className="text-sm font-medium text-gray-900">{addr.recipientName}</p>
      <p className="text-sm text-gray-600 leading-relaxed">
        {addr.addressLine1}
        {line2}
        <br />
        {addr.city}, {addr.state} – {addr.postalCode}
        <br />
        {addr.country}
      </p>
      <p className="mt-1 text-sm text-gray-500">{addr.recipientPhone}</p>
    </div>
  );
}

// ─── Component ───────────────────────────────────────────────────────────────

const OrderDetails = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<OrderDetailsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    api
      .get<OrderDetailsResponse>(`/orders/${orderId}`)
      .then((res) => setOrder(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [orderId]);

  const handleDownloadInvoice = async () => {
    if (!orderId || !order) return;
    try {
      setDownloading(true);
      const res = await api.get(`/orders/${orderId}/invoice`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(
        new Blob([res.data], { type: "application/pdf" })
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invoice-${order.orderNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      alert("Invoice not available yet. Please try again later.");
    } finally {
      setDownloading(false);
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-xl border border-gray-200 bg-white h-24"
          />
        ))}
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <p className="text-gray-500 text-sm">Order not found or access denied.</p>
        <Link
          to="/account/orders"
          className="mt-4 inline-block text-sm font-medium text-gray-900 underline"
        >
          Back to My Orders
        </Link>
      </div>
    );
  }

  const isPendingConfirmation   = order.status === "PendingConfirmation";
  const isPendingCOD            = order.status === "PendingCODConfirmation";
  const showPaymentRetry        = (order.status === "PaymentPending" || order.status === "PaymentFailed") && !!order.paymentExpiresAt;
  const showInvoice             = order.status === "Paid" || order.status === "Delivered" || order.status === "Shipped";
  const showTracking            = order.status === "Shipped" || order.status === "Delivered";
  const canReturn               = order.status === "Delivered";
  const statusColour            = STATUS_COLOUR[order.status] ?? "text-gray-700 bg-gray-100 border-gray-200";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">

      {/* ── Header ── */}
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold text-gray-900">
              Order #{order.orderNumber}
            </h1>
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-medium ${statusColour}`}
            >
              {STATUS_LABEL[order.status] ?? order.status}
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Placed on{" "}
            {new Date(order.createdAt).toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="flex gap-3">
          {canReturn && (
            <Link
              to={`/account/orders/${orderId}/return`}
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100 transition-colors"
            >
              Return / Exchange
            </Link>
          )}
          {showInvoice && (
            <button
              onClick={handleDownloadInvoice}
              disabled={downloading}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              {downloading ? "Downloading…" : "Download Invoice"}
            </button>
          )}
          <Link
            to="/account/orders"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            ← My Orders
          </Link>
        </div>
      </div>

      {/* ── Status banners ── */}
      {isPendingConfirmation && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-start gap-3">
            <span className="text-2xl leading-none">💍</span>
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Design confirmation in progress
              </p>
              <p className="mt-1 text-sm text-amber-800">
                This piece requires a quick design review before payment. Our
                jewellery expert will contact you within 24 hours to confirm
                the details and send you a secure payment link.
              </p>
              <p className="mt-2 text-xs text-amber-700">
                No amount has been charged yet.
              </p>
            </div>
          </div>
        </div>
      )}

      {isPendingCOD && (
        <div className="mb-6 rounded-xl border border-yellow-200 bg-yellow-50 p-5">
          <div className="flex items-start gap-3">
            <span className="text-2xl leading-none">🤝</span>
            <div>
              <p className="text-sm font-semibold text-yellow-900">
                COD order awaiting confirmation
              </p>
              <p className="mt-1 text-sm text-yellow-800">
                Our team will call you during store hours (10 AM – 7 PM) to
                confirm this cash-on-delivery order before we start preparing it.
              </p>
            </div>
          </div>
        </div>
      )}

      {showPaymentRetry && (
        <div className="mb-6">
          <PaymentRetryCard
            orderId={order.orderId}
            amount={order.totalAmount}
            paymentExpiresAt={order.paymentExpiresAt!}
          />
        </div>
      )}

      {/* ── Main grid ── */}
      <div className="grid gap-6 md:grid-cols-3">

        {/* ── Left col: timeline + items ── */}
        <div className="md:col-span-2 space-y-6">

          {/* Order progress */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="mb-5 text-sm font-semibold text-gray-900">
              Order Progress
            </h2>
            <OrderTimeline status={order.status} />
          </div>

          {/* Shipment Tracking */}
          {showTracking && <ShipmentTrackingTimeline orderId={order.orderId} />}

          {/* Items */}
          <div className="rounded-xl border border-gray-200 bg-white p-6">
            <h2 className="mb-4 text-sm font-semibold text-gray-900">
              Items in this order
            </h2>

            <div className="divide-y divide-gray-100">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">
                        {item.productName}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {item.jewelleryType} · {item.metalType}
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 shrink-0">
                      {fmt(item.itemTotal)}
                    </p>
                  </div>

                  {/* Price breakdown per item */}
                  <div className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500 space-y-1">
                    <div className="flex justify-between">
                      <span>Metal weight</span>
                      <span>{item.metalWeight.toFixed(2)} g</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Metal rate</span>
                      <span>{fmt(item.metalRate)} / g</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Making charge</span>
                      <span>{fmt(item.makingCharge)}</span>
                    </div>
                    {item.quantity > 1 && (
                      <div className="flex justify-between font-medium text-gray-600 border-t border-gray-200 pt-1">
                        <span>Qty × {item.quantity}</span>
                        <span>{fmt(item.itemTotal)}</span>
                      </div>
                    )}
                    <div className="text-gray-400 pt-0.5">
                      HSN: {item.hsnCode}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Right col: summary + addresses ── */}
        <div className="space-y-4 md:sticky md:top-28 h-fit">

          {/* Price summary */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-gray-900">
              Price Summary
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Sub-total</span>
                <span>{fmt(order.subTotal)}</span>
              </div>
              {/* PRD FR-13-05: GST split — 3% on metal + wastage, 5% on making */}
              {order.gstMetal != null || order.gstMaking != null ? (
                <>
                  <div className="flex justify-between text-gray-600">
                    <span>GST @ 3% (Metal + Wastage)</span>
                    <span>{fmt(order.gstMetal ?? 0)}</span>
                  </div>
                  {(order.gstMaking ?? 0) > 0 && (
                    <div className="flex justify-between text-gray-600">
                      <span>GST @ 5% (Making Charges)</span>
                      <span>{fmt(order.gstMaking ?? 0)}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex justify-between text-gray-600">
                  <span>GST</span>
                  <span>{fmt(order.taxAmount)}</span>
                </div>
              )}
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-green-700">
                  <span>Discount</span>
                  <span>– {fmt(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-gray-900 border-t border-gray-200 pt-2 mt-2">
                <span>Total</span>
                <span>{fmt(order.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Delivery promise */}
          {order.deliveryPromise && (
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <DeliveryPromise
                from={order.deliveryPromise.from}
                to={order.deliveryPromise.to}
                basis={order.deliveryPromise.basis}
              />
            </div>
          )}

          {/* Addresses */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-5">
            <AddressBlock title="Delivery Address" addr={order.shippingAddress} />
            {order.billingAddress.addressLine1 !==
              order.shippingAddress.addressLine1 && (
              <>
                <div className="border-t border-gray-100" />
                <AddressBlock title="Billing Address" addr={order.billingAddress} />
              </>
            )}
          </div>

          {/* Help */}
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-xs text-gray-500 leading-relaxed">
            <p className="font-medium text-gray-700 mb-1">Need help?</p>
            <p>
              Call us at{" "}
              <a href="tel:+919876543210" className="underline">
                +91 98765 43210
              </a>{" "}
              or visit our store in Domjur, Howrah. We're open 10 AM – 7 PM.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
