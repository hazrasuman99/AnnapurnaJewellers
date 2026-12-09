import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../../utils/axios";
import { submitReturnRequest } from "../../services/trackingApi";

type OrderItem = {
  productId: string;
  productName: string;
  quantity: number;
  itemTotal: number;
};

type OrderSummary = {
  orderId: string;
  orderNumber: string;
  status: string;
  items: OrderItem[];
};

const RETURN_REASONS = [
  "Received wrong item",
  "Item damaged or defective",
  "Quality not as expected",
  "Size / fit issue",
  "Changed my mind",
  "Other",
];

type Step = "select-items" | "reason" | "confirm";

export default function ReturnRequest() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<Step>("select-items");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Form state
  const [selectedItems, setSelectedItems] = useState<
    { productId: string; quantity: number; name: string }[]
  >([]);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");

  useEffect(() => {
    if (!orderId) return;
    api
      .get<OrderSummary>(`/orders/${orderId}`)
      .then((res) => setOrder(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]);

  const toggleItem = (item: OrderItem) => {
    setSelectedItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) return prev.filter((i) => i.productId !== item.productId);
      return [...prev, { productId: item.productId, quantity: 1, name: item.productName }];
    });
  };

  const handleSubmit = async () => {
    if (!orderId || selectedItems.length === 0 || !reason) return;
    setSubmitting(true);
    try {
      await submitReturnRequest(orderId, {
        items: selectedItems.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          name: i.name,
        })),
        reason,
        details: details || undefined,
      });
      setSubmitted(true);
    } catch {
      alert("Unable to submit return request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10 animate-pulse space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-lg bg-gray-100" />
        ))}
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center text-gray-500 text-sm">
        Order not found.
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <div className="text-5xl mb-6">✅</div>
        <h1 className="text-xl font-semibold text-gray-900 mb-3">
          Return Request Submitted
        </h1>
        <p className="text-sm text-gray-600 mb-6">
          We've received your return request for Order #{order.orderNumber}.
          Our team will review it within 1–2 business days and contact you.
        </p>
        <button
          onClick={() => navigate(`/account/orders/${orderId}`)}
          className="rounded-lg bg-gray-900 px-6 py-3 text-sm font-medium text-white hover:bg-black transition"
        >
          Back to Order
        </button>
      </div>
    );
  }

  // Step indicator
  const steps: { key: Step; label: string }[] = [
    { key: "select-items", label: "Select Items" },
    { key: "reason", label: "Reason" },
    { key: "confirm", label: "Confirm" },
  ];
  const stepIdx = steps.findIndex((s) => s.key === step);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-xl font-semibold text-gray-900 mb-1">
        Return Request
      </h1>
      <p className="text-sm text-gray-500 mb-8">Order #{order.orderNumber}</p>

      {/* Step indicators */}
      <div className="flex items-center gap-0 mb-8">
        {steps.map((s, idx) => (
          <div key={s.key} className="flex items-center flex-1">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors
                ${idx < stepIdx
                  ? "bg-green-600 text-white"
                  : idx === stepIdx
                  ? "bg-gray-900 text-white"
                  : "bg-gray-100 text-gray-400"
                }`}
            >
              {idx < stepIdx ? "✓" : idx + 1}
            </div>
            <span
              className={`ml-2 text-xs font-medium ${
                idx === stepIdx ? "text-gray-900" : "text-gray-400"
              }`}
            >
              {s.label}
            </span>
            {idx < steps.length - 1 && (
              <div
                className={`flex-1 h-px mx-3 ${idx < stepIdx ? "bg-green-400" : "bg-gray-200"}`}
              />
            )}
          </div>
        ))}
      </div>

      {/* ── Step 1: Select Items ── */}
      {step === "select-items" && (
        <div>
          <p className="text-sm text-gray-700 font-medium mb-4">
            Which items would you like to return?
          </p>
          <div className="space-y-3">
            {order.items.map((item) => {
              const isSelected = selectedItems.some((i) => i.productId === item.productId);
              return (
                <button
                  key={item.productId}
                  onClick={() => toggleItem(item)}
                  className={`w-full flex items-center gap-4 rounded-xl border p-4 text-left transition-colors
                    ${isSelected
                      ? "border-amber-400 bg-amber-50"
                      : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                >
                  <div
                    className={`h-5 w-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors
                      ${isSelected ? "border-amber-500 bg-amber-500" : "border-gray-300"}`}
                  >
                    {isSelected && (
                      <svg className="h-3 w-3 text-white" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth={2}>
                        <path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {item.productName}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">Qty: {item.quantity}</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-800 shrink-0">
                    ₹{item.itemTotal.toLocaleString("en-IN")}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            disabled={selectedItems.length === 0}
            onClick={() => setStep("reason")}
            className="mt-6 w-full rounded-lg bg-gray-900 py-3 text-sm font-medium text-white hover:bg-black disabled:opacity-50 transition"
          >
            Continue
          </button>
        </div>
      )}

      {/* ── Step 2: Reason ── */}
      {step === "reason" && (
        <div>
          <p className="text-sm text-gray-700 font-medium mb-4">
            Why are you returning?
          </p>

          <div className="space-y-2 mb-5">
            {RETURN_REASONS.map((r) => (
              <button
                key={r}
                onClick={() => setReason(r)}
                className={`w-full rounded-xl border px-4 py-3 text-left text-sm font-medium transition-colors
                  ${reason === r
                    ? "border-amber-400 bg-amber-50 text-amber-900"
                    : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                  }`}
              >
                {r}
              </button>
            ))}
          </div>

          <label className="block text-xs text-gray-600 mb-1.5 font-medium">
            Additional details (optional)
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe the issue in more detail…"
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 resize-none"
          />

          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setStep("select-items")}
              className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Back
            </button>
            <button
              disabled={!reason}
              onClick={() => setStep("confirm")}
              className="flex-1 rounded-lg bg-gray-900 py-3 text-sm font-medium text-white hover:bg-black disabled:opacity-50 transition"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Confirm ── */}
      {step === "confirm" && (
        <div>
          <p className="text-sm text-gray-700 font-medium mb-4">
            Confirm your return request
          </p>

          <div className="rounded-xl border border-gray-200 bg-gray-50 p-5 space-y-3 text-sm mb-6">
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-1">
                Items
              </p>
              {selectedItems.map((i) => (
                <p key={i.productId} className="text-gray-800">{i.name}</p>
              ))}
            </div>
            <div className="border-t border-gray-200 pt-3">
              <p className="text-xs text-gray-500 uppercase tracking-wide font-medium mb-1">
                Reason
              </p>
              <p className="text-gray-800">{reason}</p>
              {details && <p className="text-gray-600 mt-1 text-xs">{details}</p>}
            </div>
          </div>

          <div className="rounded-lg border border-blue-100 bg-blue-50 px-4 py-3 text-xs text-blue-800 mb-6">
            Our team will review your request within 1–2 business days. Please
            keep the item in its original condition until we arrange a pickup.
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setStep("reason")}
              className="flex-1 rounded-lg border border-gray-300 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
            >
              Back
            </button>
            <button
              disabled={submitting}
              onClick={handleSubmit}
              className="flex-1 rounded-lg bg-amber-600 py-3 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
            >
              {submitting ? "Submitting…" : "Submit Return Request"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
