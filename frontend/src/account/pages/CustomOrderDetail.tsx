import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getCustomOrderById, type CustomOrder } from "../../services/customOrderApi";

const STATUS_COLOUR: Record<string, string> = {
  Draft: "text-gray-500 bg-gray-50 border-gray-200",
  Submitted: "text-blue-700 bg-blue-50 border-blue-200",
  UnderReview: "text-amber-700 bg-amber-50 border-amber-200",
  PendingCustomerInput: "text-orange-700 bg-orange-50 border-orange-200",
  Quoted: "text-purple-700 bg-purple-50 border-purple-200",
  QuoteSent: "text-purple-700 bg-purple-50 border-purple-200",
  QuoteAccepted: "text-green-700 bg-green-50 border-green-200",
  Confirmed: "text-green-700 bg-green-50 border-green-200",
  QuoteRejected: "text-red-700 bg-red-50 border-red-200",
  AdvancePaid: "text-teal-700 bg-teal-50 border-teal-200",
  InProduction: "text-cyan-700 bg-cyan-50 border-cyan-200",
  ReadyForApproval: "text-indigo-700 bg-indigo-50 border-indigo-200",
  ApprovedByCustomer: "text-green-700 bg-green-50 border-green-200",
  Fulfilled: "text-gray-600 bg-gray-100 border-gray-200",
  Delivered: "text-gray-600 bg-gray-100 border-gray-200",
  Cancelled: "text-red-700 bg-red-50 border-red-200",
};

const STATUS_STEP: Record<string, number> = {
  Draft: -1,
  Submitted: 0,
  UnderReview: 1,
  PendingCustomerInput: 1,
  Quoted: 2,
  QuoteSent: 2,
  QuoteAccepted: 3,
  Confirmed: 3,
  AdvancePaid: 3,
  InProduction: 4,
  ReadyForApproval: 4,
  ApprovedByCustomer: 4,
  Fulfilled: 5,
  Delivered: 5,
  QuoteRejected: -1,
  Cancelled: -1,
};

const TIMELINE_STEPS = [
  { key: "Submitted", label: "Request Submitted", icon: "✏️" },
  { key: "UnderReview", label: "Under Review", icon: "🔍" },
  { key: "QuoteSent", label: "Quote Sent", icon: "💬" },
  { key: "Confirmed", label: "Order Confirmed", icon: "✅" },
  { key: "InProduction", label: "In Production", icon: "🔨" },
  { key: "Delivered", label: "Delivered", icon: "📦" },
];

export default function CustomOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<CustomOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getCustomOrderById(id)
      .then(setOrder)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-28" />
        ))}
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-gray-500">Request not found.</p>
        <Link to="/account/custom-orders" className="mt-4 inline-block text-sm text-amber-600 hover:underline">
          ← Back to Custom Orders
        </Link>
      </div>
    );
  }

  const currentStep = STATUS_STEP[order.status] ?? 0;
  const isCancelled = order.status === "Cancelled" || order.status === "QuoteRejected";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 space-y-6">
      {/* Header */}
      <div>
        <button
          onClick={() => navigate("/account/custom-orders")}
          className="text-sm text-gray-400 hover:text-gray-600 mb-3 flex items-center gap-1"
        >
          ← Custom Orders
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{order.productType}</h1>
            <p className="text-sm text-gray-500 mt-0.5">#{order.requestNumber}</p>
          </div>
          <span
            className={`mt-1 rounded-full border px-3 py-1 text-xs font-medium flex-shrink-0 ${
              STATUS_COLOUR[order.status] ?? "text-gray-700 bg-gray-100 border-gray-200"
            }`}
          >
            {order.status}
          </span>
        </div>
      </div>

      {/* Timeline */}
      {!isCancelled && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-5">Progress</h2>
          <div className="relative">
            {/* Line */}
            <div className="absolute left-3.5 top-4 bottom-4 w-px bg-gray-200" />

            <div className="space-y-5">
              {TIMELINE_STEPS.map((step, idx) => {
                const done = idx < currentStep;
                const active = idx === currentStep;
                return (
                  <div key={step.key} className="flex items-start gap-4 relative">
                    <div
                      className={`relative z-10 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-sm transition-colors
                        ${done
                          ? "bg-green-500 text-white"
                          : active
                          ? "bg-amber-600 text-white ring-4 ring-amber-100"
                          : "bg-white border-2 border-gray-200 text-gray-300"
                        }`}
                    >
                      {done ? "✓" : active ? step.icon : ""}
                    </div>
                    <div className="pt-0.5">
                      <p
                        className={`text-sm font-medium ${
                          done || active ? "text-gray-900" : "text-gray-400"
                        }`}
                      >
                        {step.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Quote card */}
      {order.quoteAmount && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
          <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">
            Your Quote
          </p>
          <p className="text-3xl font-bold text-amber-800">
            ₹{order.quoteAmount.toLocaleString("en-IN")}
          </p>
          {order.status === "QuoteSent" && (
            <p className="text-sm text-amber-700 mt-2">
              Please contact us to confirm this order and proceed with payment.
            </p>
          )}
        </div>
      )}

      {/* Admin note */}
      {order.adminNotes && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3">
          <p className="text-xs font-semibold text-blue-700 mb-1">Message from us</p>
          <p className="text-sm text-blue-800">{order.adminNotes}</p>
        </div>
      )}

      {/* Request details */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700">Request Details</h2>

        <div className="grid grid-cols-2 gap-4 text-sm">
          {order.metalPreference && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Metal</p>
              <p className="font-medium text-gray-900">{order.metalPreference}</p>
            </div>
          )}
          {order.purityPreference && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Purity</p>
              <p className="font-medium text-gray-900">{order.purityPreference}</p>
            </div>
          )}
          {order.gemstonePreferences && order.gemstonePreferences.length > 0 && (
            <div className="col-span-2">
              <p className="text-xs text-gray-400 mb-0.5">Gemstones</p>
              <p className="font-medium text-gray-900">
                {Array.isArray(order.gemstonePreferences)
                  ? order.gemstonePreferences.join(", ")
                  : order.gemstonePreferences}
              </p>
            </div>
          )}
          {(order.budgetMin || order.budgetMax) && (
            <div className="col-span-2">
              <p className="text-xs text-gray-400 mb-0.5">Budget</p>
              <p className="font-medium text-gray-900">
                {order.budgetMin && order.budgetMax
                  ? `₹${order.budgetMin.toLocaleString("en-IN")} – ₹${order.budgetMax.toLocaleString("en-IN")}`
                  : order.budgetMax
                  ? `Up to ₹${order.budgetMax.toLocaleString("en-IN")}`
                  : `From ₹${order.budgetMin?.toLocaleString("en-IN")}`}
              </p>
            </div>
          )}
        </div>

        <div>
          <p className="text-xs text-gray-400 mb-1">Description</p>
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
            {order.description}
          </p>
        </div>

        {order.referenceImageUrls && order.referenceImageUrls.length > 0 && (
          <div>
            <p className="text-xs text-gray-400 mb-2">Reference Images</p>
            <div className="flex gap-2 flex-wrap">
              {order.referenceImageUrls.map((url, i) => (
                <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                  <img
                    src={url}
                    alt={`Reference ${i + 1}`}
                    className="w-20 h-20 rounded-lg object-cover border hover:opacity-80 transition"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {order.callbackDate && (
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Callback Requested</p>
            <p className="text-sm font-medium text-gray-900">
              {new Date(order.callbackDate).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "long",
                year: "numeric",
              })}
              {order.callbackTimeSlot && ` at ${order.callbackTimeSlot}`}
            </p>
          </div>
        )}

        <p className="text-xs text-gray-400">
          Submitted on{" "}
          {new Date(order.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>

      {/* Help */}
      <div className="rounded-xl border border-gray-200 bg-gray-50 px-5 py-4 text-sm text-gray-600">
        Have questions about your request?{" "}
        <a href="tel:" className="text-amber-700 font-medium hover:underline">
          Call us
        </a>{" "}
        or{" "}
        <a href="https://wa.me/" className="text-green-700 font-medium hover:underline">
          WhatsApp us
        </a>
        , quoting your request number <strong>{order.requestNumber}</strong>.
      </div>
    </div>
  );
}
