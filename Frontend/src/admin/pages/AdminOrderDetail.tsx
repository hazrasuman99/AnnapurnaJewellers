import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import {
  getAdminOrderDetail,
  updateOrderStatus,
  cancelOrder,
  refundOrder,
  addAdminNote,
} from "../services/adminApi";
import type { AdminOrderDetail, AdminOrderNote } from "../types/adminOrder";
import {
  STATUS_LABEL,
  STATUS_COLOUR,
  NEXT_STATUSES,
} from "../types/adminOrder";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

function AddressBlock({
  title,
  addr,
}: {
  title: string;
  addr: AdminOrderDetail["shippingAddress"];
}) {
  const line2 = addr.addressLine2 ? `, ${addr.addressLine2}` : "";
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1">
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

// ─── Status transition button labels ─────────────────────────────────────────

const ACTION_LABEL: Record<string, string> = {
  PaymentPending:  "Send Payment Link",
  Paid:            "Mark as Paid",
  Processing:      "Start Processing",
  Shipped:         "Mark as Shipped",
  Delivered:       "Mark as Delivered",
  Cancelled:       "Cancel Order",
  PaymentFailed:   "Mark Payment Failed",
};

// CTA colours — destructive actions get red, confirmations get green
const ACTION_COLOUR: Record<string, string> = {
  Processing:  "bg-blue-600 hover:bg-blue-700 text-white",
  Shipped:     "bg-blue-600 hover:bg-blue-700 text-white",
  Delivered:   "bg-emerald-600 hover:bg-emerald-700 text-white",
  Paid:        "bg-green-600 hover:bg-green-700 text-white",
  PaymentPending: "bg-amber-600 hover:bg-amber-700 text-white",
  Cancelled:   "bg-red-600 hover:bg-red-700 text-white",
  PaymentFailed: "bg-red-500 hover:bg-red-600 text-white",
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function AdminOrderDetail() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();

  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Refund modal state
  const [showRefund, setShowRefund] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refundNotes, setRefundNotes] = useState("");

  // Admin note state
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    getAdminOrderDetail(orderId)
      .then(setOrder)
      .catch(() => setError("Failed to load order."))
      .finally(() => setLoading(false));
  }, [orderId]);

  const flash = (msg: string, type: "ok" | "err" = "ok") => {
    if (type === "ok") { setSuccess(msg); setError(null); }
    else { setError(msg); setSuccess(null); }
    setTimeout(() => { setSuccess(null); setError(null); }, 4000);
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!order || busy) return;

    const confirmMsg =
      newStatus === "Cancelled"
        ? "Cancel this order? This cannot be undone."
        : newStatus === "Paid"
        ? "Manually mark this order as Paid? Only do this after confirming payment."
        : null;

    if (confirmMsg && !window.confirm(confirmMsg)) return;

    setBusy(true);
    try {
      await updateOrderStatus(order.orderId, newStatus);
      setOrder((prev) => prev ? { ...prev, status: newStatus } : prev);
      flash(`Status updated to "${STATUS_LABEL[newStatus] ?? newStatus}"`);
    } catch (e: any) {
      flash(e?.response?.data?.message ?? "Status update failed.", "err");
    } finally {
      setBusy(false);
    }
  };

  const handleRefund = async () => {
    if (!order || !refundReason.trim() || busy) return;
    setBusy(true);
    try {
      await refundOrder(order.orderId, refundReason.trim(), refundNotes.trim() || undefined);
      setOrder((prev) => prev ? { ...prev, status: "Refunded" } : prev);
      setShowRefund(false);
      setRefundReason("");
      setRefundNotes("");
      flash("Refund initiated.");
    } catch (e: any) {
      flash(e?.response?.data?.message ?? "Refund failed.", "err");
    } finally {
      setBusy(false);
    }
  };

  const handleAddNote = async () => {
    if (!order || !noteText.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const saved: AdminOrderNote = await addAdminNote(order.orderId, noteText.trim());
      setOrder((prev) =>
        prev ? { ...prev, adminNotes: [saved, ...prev.adminNotes] } : prev
      );
      setNoteText("");
      flash("Note saved.");
    } catch {
      flash("Failed to save note.", "err");
    } finally {
      setSavingNote(false);
    }
  };

  // ── Loading ──
  if (loading) {
    return (
      <div className="p-8 space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse h-20 rounded-xl bg-gray-100" />
        ))}
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-8 text-center text-gray-500">
        <p>Order not found.</p>
        <Link to="/admin/orders" className="mt-3 inline-block underline text-sm">
          ← Back to Orders
        </Link>
      </div>
    );
  }

  const nextStatuses = NEXT_STATUSES[order.status] ?? [];
  const canRefund = order.status === "Paid";
  const statusColour = STATUS_COLOUR[order.status] ?? "bg-gray-100 text-gray-700";

  const isPendingCOD = order.status === "PendingCODConfirmation";
  const isPendingDesign = order.status === "PendingConfirmation";

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-semibold text-gray-900">
              {order.orderNumber}
            </h1>
            <span
              className={`rounded-full px-3 py-0.5 text-xs font-medium ${statusColour}`}
            >
              {STATUS_LABEL[order.status] ?? order.status}
            </span>
            {order.isExchangeOrder && (
              <span className="rounded-full bg-indigo-100 text-indigo-800 px-3 py-0.5 text-xs font-medium">
                Exchange Order
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Created{" "}
            {new Date(order.createdAt).toLocaleString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        <Link
          to="/admin/orders"
          className="text-sm font-medium text-gray-600 hover:text-gray-900 underline"
        >
          ← All Orders
        </Link>
      </div>

      {/* ── Toast ── */}
      {(success || error) && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            success
              ? "bg-green-50 border border-green-200 text-green-800"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}
        >
          {success ?? error}
        </div>
      )}

      {/* ── Action banners ── */}
      {isPendingDesign && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl">💍</span>
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Design confirmation required
              </p>
              <p className="mt-1 text-sm text-amber-800">
                Call the customer to confirm design details. Once confirmed, click
                "Send Payment Link" to move the order to Payment Pending — a secure
                payment link will be sent to the customer.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleStatusChange("PaymentPending")}
            disabled={busy}
            className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white px-5 py-2 text-sm font-medium transition disabled:opacity-50"
          >
            {busy ? "Updating…" : "✓ Design Confirmed — Send Payment Link"}
          </button>
        </div>
      )}

      {isPendingCOD && (
        <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🤝</span>
            <div>
              <p className="text-sm font-semibold text-yellow-900">
                COD confirmation required
              </p>
              <p className="mt-1 text-sm text-yellow-800">
                Call the customer (10 AM – 7 PM) to confirm this cash-on-delivery
                order. Once verbally confirmed, click below to start processing.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleStatusChange("Processing")}
            disabled={busy}
            className="rounded-lg bg-yellow-600 hover:bg-yellow-700 text-white px-5 py-2 text-sm font-medium transition disabled:opacity-50"
          >
            {busy ? "Updating…" : "✓ COD Confirmed — Start Processing"}
          </button>
        </div>
      )}

      {/* ── Main grid ── */}
      <div className="grid gap-6 md:grid-cols-3">

        {/* ── Left col: items + addresses ── */}
        <div className="md:col-span-2 space-y-5">

          {/* Items */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Order Items</h2>
            <div className="divide-y divide-gray-100">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {item.productName}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.jewelleryType} · {item.metalType} · {item.metalWeight.toFixed(2)}g
                      </p>
                    </div>
                    <p className="text-sm font-semibold text-gray-900 shrink-0">
                      {fmt(item.itemTotal)}
                    </p>
                  </div>
                  <div className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-500 space-y-1">
                    <div className="flex justify-between">
                      <span>Metal rate</span>
                      <span>{fmt(item.metalRate)}/g</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Making charge</span>
                      <span>{fmt(item.makingCharge)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Qty</span>
                      <span>{item.quantity}</span>
                    </div>
                    <div className="text-gray-400">HSN: {item.hsnCode}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Addresses */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-5">
            <AddressBlock title="Shipping Address" addr={order.shippingAddress} />
            {order.billingAddress.addressLine1 !== order.shippingAddress.addressLine1 && (
              <>
                <div className="border-t border-gray-100" />
                <AddressBlock title="Billing Address" addr={order.billingAddress} />
              </>
            )}
          </div>

          {/* Admin Notes */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-4">
            <h2 className="text-sm font-semibold text-gray-900">Internal Notes</h2>

            {/* Add note */}
            <div className="space-y-2">
              <textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add an internal note (not visible to customer)…"
                rows={3}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
              />
              <button
                onClick={handleAddNote}
                disabled={savingNote || !noteText.trim()}
                className="rounded-lg bg-gray-900 text-white px-4 py-2 text-sm font-medium hover:bg-black disabled:opacity-40 transition"
              >
                {savingNote ? "Saving…" : "Add Note"}
              </button>
            </div>

            {/* Existing notes */}
            {order.adminNotes.length > 0 ? (
              <ul className="space-y-3">
                {order.adminNotes.map((n) => (
                  <li
                    key={n.noteId}
                    className="rounded-lg bg-gray-50 border border-gray-100 px-4 py-3"
                  >
                    <p className="text-sm text-gray-800">{n.note}</p>
                    <p className="mt-1 text-xs text-gray-400">
                      {n.createdBy} ·{" "}
                      {new Date(n.createdAt).toLocaleString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-gray-400">No notes yet.</p>
            )}
          </div>
        </div>

        {/* ── Right col: financials + actions ── */}
        <div className="space-y-4">

          {/* Price Summary */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Price Summary</h2>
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

          {/* Status Actions */}
          {(nextStatuses.length > 0 || canRefund) && (
            <div className="rounded-xl border border-gray-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-semibold text-gray-900">Actions</h2>

              {/* Next status buttons — exclude Cancel here (shown separately) */}
              {nextStatuses
                .filter((s) => s !== "Cancelled")
                .map((s) => (
                  <button
                    key={s}
                    onClick={() => handleStatusChange(s)}
                    disabled={busy}
                    className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium transition disabled:opacity-50 ${
                      ACTION_COLOUR[s] ?? "bg-gray-900 hover:bg-black text-white"
                    }`}
                  >
                    {busy ? "Updating…" : (ACTION_LABEL[s] ?? `Move to ${STATUS_LABEL[s] ?? s}`)}
                  </button>
                ))}

              {/* Refund */}
              {canRefund && (
                <button
                  onClick={() => setShowRefund(true)}
                  disabled={busy}
                  className="w-full rounded-lg border border-orange-300 bg-orange-50 text-orange-800 px-4 py-2.5 text-sm font-medium hover:bg-orange-100 transition disabled:opacity-50"
                >
                  Initiate Refund
                </button>
              )}

              {/* Cancel — destructive, shown last */}
              {nextStatuses.includes("Cancelled") && (
                <button
                  onClick={() => handleStatusChange("Cancelled")}
                  disabled={busy}
                  className="w-full rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-2.5 text-sm font-medium hover:bg-red-100 transition disabled:opacity-50"
                >
                  Cancel Order
                </button>
              )}
            </div>
          )}

          {/* Payment expiry notice */}
          {order.paymentExpiresAt && order.status === "PaymentPending" && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
              <p className="font-semibold mb-1">Payment window</p>
              <p>
                Expires at{" "}
                {new Date(order.paymentExpiresAt).toLocaleString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "short",
                })}
              </p>
            </div>
          )}

          {/* User ID */}
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-xs text-gray-500 leading-relaxed">
            <p className="font-medium text-gray-700 mb-1">Customer</p>
            <p className="font-mono break-all">{order.userId}</p>
          </div>
        </div>
      </div>

      {/* ── Refund modal ── */}
      {showRefund && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4 shadow-xl">
            <h2 className="text-lg font-semibold text-gray-900">Initiate Refund</h2>
            <p className="text-sm text-gray-600">
              Refund for <strong>{order.orderNumber}</strong> —{" "}
              {fmt(order.totalAmount)}
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Reason <span className="text-red-500">*</span>
                </label>
                <select
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
                >
                  <option value="">Select reason…</option>
                  <option value="CustomerRequest">Customer request</option>
                  <option value="ItemDamaged">Item damaged</option>
                  <option value="WrongItemSent">Wrong item sent</option>
                  <option value="OrderCancelled">Order cancelled</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Additional notes
                </label>
                <textarea
                  value={refundNotes}
                  onChange={(e) => setRefundNotes(e.target.value)}
                  placeholder="Optional details…"
                  rows={3}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowRefund(false)}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleRefund}
                disabled={busy || !refundReason}
                className="flex-1 rounded-lg bg-orange-600 hover:bg-orange-700 text-white px-4 py-2.5 text-sm font-medium transition disabled:opacity-50"
              >
                {busy ? "Processing…" : "Confirm Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
