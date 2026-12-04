import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAdminCustomOrderById,
  updateCustomOrderStatus,
  sendQuote,
  updateAdminNotes,
  type AdminCustomOrder,
  type CustomOrderStatus,
} from "../services/adminCustomOrderApi";

const STATUS_COLOUR: Record<CustomOrderStatus, string> = {
  Draft: "bg-gray-100 text-gray-500",
  Submitted: "bg-blue-100 text-blue-700",
  UnderReview: "bg-amber-100 text-amber-700",
  PendingCustomerInput: "bg-orange-100 text-orange-700",
  Quoted: "bg-purple-100 text-purple-700",
  QuoteAccepted: "bg-green-100 text-green-700",
  QuoteRejected: "bg-red-100 text-red-700",
  AdvancePaid: "bg-teal-100 text-teal-700",
  InProduction: "bg-cyan-100 text-cyan-700",
  ReadyForApproval: "bg-indigo-100 text-indigo-700",
  ApprovedByCustomer: "bg-green-100 text-green-700",
  Fulfilled: "bg-gray-100 text-gray-600",
  Cancelled: "bg-red-100 text-red-700",
};

const NEXT_STATUSES: Partial<Record<CustomOrderStatus, CustomOrderStatus[]>> = {
  Submitted: ["UnderReview", "Cancelled"],
  UnderReview: ["PendingCustomerInput", "Quoted", "Cancelled"],
  PendingCustomerInput: ["UnderReview", "Quoted", "Cancelled"],
  Quoted: ["Cancelled"],
  QuoteAccepted: ["AdvancePaid", "InProduction"],
  AdvancePaid: ["InProduction"],
  InProduction: ["ReadyForApproval"],
  ReadyForApproval: ["ApprovedByCustomer"],
  ApprovedByCustomer: ["Fulfilled"],
};

export default function AdminCustomOrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<AdminCustomOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  // Quote form
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [quoteAmount, setQuoteAmount] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");

  // Admin notes
  const [notesText, setNotesText] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (!orderId) return;
    getAdminCustomOrderById(orderId)
      .then((o) => {
        setOrder(o);
        setNotesText(o.adminNotes ?? "");
        setQuoteAmount(o.quoteAmount ? String(o.quoteAmount) : "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]);

  const handleStatusUpdate = async (newStatus: CustomOrderStatus) => {
    if (!orderId) return;
    setWorking(true);
    try {
      await updateCustomOrderStatus(orderId, newStatus);
      setOrder((o) => o ? { ...o, status: newStatus } : o);
      showToast(`Status → ${newStatus}`);
    } catch {
      showToast("Failed to update status");
    } finally {
      setWorking(false);
    }
  };

  const handleSendQuote = async () => {
    if (!orderId || !quoteAmount) return;
    setWorking(true);
    try {
      const amount = Number(quoteAmount);
      await sendQuote(orderId, amount, quoteNotes || undefined);
      setOrder((o) => o ? { ...o, quoteAmount: amount, status: "Quoted" as const, adminNotes: quoteNotes || o.adminNotes } : o);
      setShowQuoteForm(false);
      showToast("Quote sent to customer ✓");
    } catch {
      showToast("Failed to send quote");
    } finally {
      setWorking(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!orderId) return;
    setSavingNotes(true);
    try {
      await updateAdminNotes(orderId, notesText);
      setOrder((o) => o ? { ...o, adminNotes: notesText } : o);
      showToast("Notes saved ✓");
    } catch {
      showToast("Failed to save notes");
    } finally {
      setSavingNotes(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-28" />)}
      </div>
    );
  }

  if (!order) {
    return <div className="p-6 text-center text-gray-500">Order not found.</div>;
  }

  const nextStatuses = NEXT_STATUSES[order.status as CustomOrderStatus] ?? [];

  return (
    <div className="p-6 max-w-4xl space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/admin/custom-orders")} className="text-gray-400 hover:text-gray-600">← Back</button>
          <div>
            <h1 className="text-xl font-bold text-gray-900 font-mono">{order.requestNumber}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOUR[order.status as CustomOrderStatus]}`}>
              {order.status}
            </span>
          </div>
        </div>

        {/* Status transitions */}
        <div className="flex flex-wrap gap-2">
          {nextStatuses.map((s) => (
            <button
              key={s}
              onClick={() => handleStatusUpdate(s)}
              disabled={working}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 transition"
            >
              → {s}
            </button>
          ))}
          {(order.status === "Submitted" || order.status === "UnderReview") && (
            <button
              onClick={() => setShowQuoteForm(true)}
              className="rounded-lg bg-amber-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-amber-700 transition"
            >
              Send Quote
            </button>
          )}
        </div>
      </div>

      {/* Customer */}
      <div className="bg-white rounded-xl border p-5 space-y-2">
        <h2 className="font-semibold text-gray-800 text-sm">Customer</h2>
        <p className="font-medium text-gray-900">{order.customerName}</p>
        <p className="text-sm text-gray-500">{order.customerPhone}</p>
        {order.callbackDate && (
          <p className="text-sm text-gray-500">
            Callback: {new Date(order.callbackDate).toLocaleDateString("en-IN")}
            {order.callbackTimeSlot && ` at ${order.callbackTimeSlot}`}
          </p>
        )}
      </div>

      {/* Request details */}
      <div className="bg-white rounded-xl border p-5 space-y-4">
        <h2 className="font-semibold text-gray-800 text-sm">Request Details</h2>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs text-gray-400 mb-0.5">Product Type</p>
            <p className="font-medium text-gray-900">{order.productType}</p>
          </div>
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
          {order.gemstonePreferences && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Gemstones</p>
              <p className="font-medium text-gray-900">{order.gemstonePreferences}</p>
            </div>
          )}
          {(order.budgetMin || order.budgetMax) && (
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Budget</p>
              <p className="font-medium text-gray-900">
                {order.budgetMin && order.budgetMax
                  ? `₹${order.budgetMin.toLocaleString("en-IN")} – ₹${order.budgetMax.toLocaleString("en-IN")}`
                  : order.budgetMax
                  ? `up to ₹${order.budgetMax.toLocaleString("en-IN")}`
                  : `from ₹${order.budgetMin?.toLocaleString("en-IN")}`}
              </p>
            </div>
          )}
        </div>

        <div>
          <p className="text-xs text-gray-400 mb-1">Description</p>
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{order.description}</p>
        </div>

        {/* Reference images */}
        {order.referenceImageUrls.length > 0 && (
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
      </div>

      {/* Quote */}
      <div className="bg-white rounded-xl border p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-800 text-sm">Quote</h2>
          {order.quoteAmount && (
            <button
              onClick={() => setShowQuoteForm(true)}
              className="text-xs text-amber-600 hover:text-amber-800"
            >
              Revise quote
            </button>
          )}
        </div>

        {order.quoteAmount ? (
          <div>
            <p className="text-2xl font-bold text-amber-700">
              ₹{order.quoteAmount.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-gray-400">Sent to customer</p>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-400">No quote sent yet.</p>
            <button
              onClick={() => setShowQuoteForm(true)}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 transition"
            >
              Send Quote
            </button>
          </div>
        )}

        {/* Quote form inline */}
        {showQuoteForm && (
          <div className="border-t pt-4 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Quote Amount (₹) *</label>
                <input
                  type="number"
                  min={0}
                  value={quoteAmount}
                  onChange={(e) => setQuoteAmount(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="e.g. 45000"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Notes to Customer</label>
              <textarea
                rows={3}
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder="Any details about the quote, timeline, materials…"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSendQuote}
                disabled={!quoteAmount || working}
                className="rounded-lg bg-amber-600 px-5 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
              >
                {working ? "Sending…" : "Send Quote"}
              </button>
              <button onClick={() => setShowQuoteForm(false)} className="text-sm text-gray-500 hover:text-gray-700">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Admin Notes */}
      <div className="bg-white rounded-xl border p-5 space-y-3">
        <h2 className="font-semibold text-gray-800 text-sm">Internal Notes</h2>
        <textarea
          rows={4}
          value={notesText}
          onChange={(e) => setNotesText(e.target.value)}
          placeholder="Internal notes visible only to admins…"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
        />
        <button
          onClick={handleSaveNotes}
          disabled={savingNotes}
          className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50 transition"
        >
          {savingNotes ? "Saving…" : "Save Notes"}
        </button>
      </div>
    </div>
  );
}
