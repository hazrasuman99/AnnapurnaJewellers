import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAdminOrderById,
  updateOrderStatus,
  assignShipment,
  confirmCod,
  addAdminNote,
  type AdminOrderDetail,
  type AdminOrderStatus,
} from "../services/adminOrderApi";

const STATUS_COLOURS: Record<string, string> = {
  Pending: "bg-yellow-100 text-yellow-700",
  PaymentPending: "bg-orange-100 text-orange-700",
  Confirmed: "bg-blue-100 text-blue-700",
  Processing: "bg-indigo-100 text-indigo-700",
  Shipped: "bg-purple-100 text-purple-700",
  Delivered: "bg-green-100 text-green-700",
  Cancelled: "bg-red-100 text-red-700",
  Refunded: "bg-gray-100 text-gray-600",
  ReturnRequested: "bg-amber-100 text-amber-700",
  Returned: "bg-teal-100 text-teal-700",
};

const NEXT_STATUSES: Record<string, AdminOrderStatus[]> = {
  Pending: ["Confirmed", "Cancelled"],
  PaymentPending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: ["ReturnRequested"],
  ReturnRequested: ["Returned", "Delivered"],
};

export default function AdminOrderView() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Shipment form
  const [showAwbForm, setShowAwbForm] = useState(false);
  const [trackingId, setTrackingId] = useState("");
  const [courierName, setCourierName] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [eta, setEta] = useState("");
  const [savingAwb, setSavingAwb] = useState(false);

  // Note form
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (!orderId) return;
    getAdminOrderById(orderId)
      .then(setOrder)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleStatusUpdate = async (newStatus: AdminOrderStatus) => {
    if (!orderId) return;
    try {
      await updateOrderStatus(orderId, newStatus);
      setOrder((o) => o ? { ...o, status: newStatus } : o);
      showToast(`Status updated to ${newStatus}`);
    } catch {
      showToast("Failed to update status");
    }
  };

  const handleAssignAwb = async () => {
    if (!orderId) return;
    setSavingAwb(true);
    try {
      await assignShipment(orderId, {
        courierName,
        trackingId,
        trackingUrl: trackingUrl || undefined,
        estimatedDeliveryDate: eta || undefined,
      });
      setOrder((o) => o ? {
        ...o,
        awbCode: trackingId,
        shippingProvider: courierName,
        estimatedDelivery: eta || null,
      } : o);
      setShowAwbForm(false);
      setTrackingId(""); setCourierName(""); setTrackingUrl(""); setEta("");
      showToast("Shipment details saved ✓");
    } catch {
      showToast("Failed to save shipment");
    } finally {
      setSavingAwb(false);
    }
  };

  const handleConfirmCod = async () => {
    if (!orderId) return;
    try {
      await confirmCod(orderId);
      setOrder((o) => o ? { ...o, isCodConfirmed: true } : o);
      showToast("COD confirmed ✓");
    } catch {
      showToast("Failed to confirm COD");
    }
  };

  const handleAddNote = async () => {
    if (!orderId || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await addAdminNote(orderId, noteText);
      setOrder((o) =>
        o
          ? {
              ...o,
              notes: [
                ...o.notes,
                {
                  id: Date.now().toString(),
                  note: noteText,
                  createdAt: new Date().toISOString(),
                  createdBy: "Admin",
                },
              ],
            }
          : o
      );
      setNoteText("");
      showToast("Note added ✓");
    } catch {
      showToast("Failed to add note");
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[1, 2, 3].map((i) => <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-32" />)}
      </div>
    );
  }

  if (!order) {
    return <div className="p-6 text-center text-gray-500">Order not found.</div>;
  }

  const nextStatuses = NEXT_STATUSES[order.status] ?? [];

  return (
    <div className="p-6 max-w-5xl space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/admin/orders")} className="text-gray-400 hover:text-gray-600">← Back</button>
          <div>
            <h1 className="text-xl font-bold text-gray-900 font-mono">{order.orderNumber}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOURS[order.status] ?? "bg-gray-100 text-gray-600"}`}>
              {order.status}
            </span>
          </div>
        </div>

        {/* Status transitions */}
        {nextStatuses.length > 0 && (
          <div className="flex gap-2">
            {nextStatuses.map((s) => (
              <button
                key={s}
                onClick={() => handleStatusUpdate(s)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 transition"
              >
                → {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Customer + Address */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border p-5 space-y-2">
          <h2 className="font-semibold text-gray-800 text-sm">Customer</h2>
          <p className="text-gray-900 font-medium">{order.customerName}</p>
          <p className="text-sm text-gray-500">{order.customerPhone}</p>
          <p className="text-sm text-gray-500">{order.customerEmail}</p>
        </div>
        <div className="bg-white rounded-xl border p-5 space-y-2">
          <h2 className="font-semibold text-gray-800 text-sm">Shipping Address</h2>
          <p className="text-sm text-gray-700">
            {order.shippingAddress.line1}
            {order.shippingAddress.line2 && `, ${order.shippingAddress.line2}`}
          </p>
          <p className="text-sm text-gray-700">
            {order.shippingAddress.city}, {order.shippingAddress.state} — {order.shippingAddress.pincode}
          </p>
        </div>
      </div>

      {/* COD confirm */}
      {order.paymentMethod === "COD" && order.isCodConfirmed === false && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-orange-800">COD Order — Not Yet Confirmed</p>
            <p className="text-xs text-orange-600">Confirm once customer commits to accepting delivery.</p>
          </div>
          <button
            onClick={handleConfirmCod}
            className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 transition"
          >
            Confirm COD
          </button>
        </div>
      )}

      {/* AWB */}
      <div className="bg-white rounded-xl border p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-800 text-sm">Shipment</h2>
          <button
            onClick={() => setShowAwbForm(!showAwbForm)}
            className="text-xs text-amber-600 hover:text-amber-800"
          >
            {order.awbCode ? "Update Shipment" : "+ Assign Shipment"}
          </button>
        </div>

        {order.awbCode ? (
          <div className="text-sm space-y-1">
            <p><span className="text-gray-500">Tracking ID:</span> <span className="font-mono font-medium">{order.awbCode}</span></p>
            <p><span className="text-gray-500">Courier:</span> {order.shippingProvider}</p>
            {order.estimatedDelivery && (
              <p><span className="text-gray-500">ETA:</span> {new Date(order.estimatedDelivery).toLocaleDateString("en-IN")}</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No shipment assigned yet.</p>
        )}

        {showAwbForm && (
          <div className="border-t pt-3 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Courier / Provider *</label>
                <select
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="">Select…</option>
                  <option value="Shiprocket">Shiprocket</option>
                  <option value="Delhivery">Delhivery</option>
                  <option value="BlueDart">BlueDart</option>
                  <option value="DTDC">DTDC</option>
                  <option value="FedEx">FedEx</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Tracking ID / AWB *</label>
                <input
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="e.g. 123456789012"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Tracking URL</label>
                <input
                  value={trackingUrl}
                  onChange={(e) => setTrackingUrl(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="https://…"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Estimated Delivery</label>
                <input
                  type="date"
                  value={eta}
                  onChange={(e) => setEta(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleAssignAwb}
                disabled={!trackingId || !courierName || savingAwb}
                className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
              >
                {savingAwb ? "Saving…" : "Save Shipment"}
              </button>
              <button onClick={() => { setShowAwbForm(false); setTrackingId(""); setCourierName(""); setTrackingUrl(""); setEta(""); }} className="text-sm text-gray-500 hover:text-gray-700">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Order items */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="px-5 py-4 border-b">
          <h2 className="font-semibold text-gray-800 text-sm">Items</h2>
        </div>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gray-100 flex-shrink-0 overflow-hidden">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-300">💍</div>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{item.productName}</p>
                      <p className="text-xs text-gray-400">{item.variantDescription}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-right text-gray-500">×{item.quantity}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">
                  ₹{item.totalPrice.toLocaleString("en-IN")}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 text-sm">
            <tr>
              <td colSpan={2} className="px-4 py-3 text-right text-gray-500">Discount</td>
              <td className="px-4 py-3 text-right text-green-600">−₹{order.discountAmount.toLocaleString("en-IN")}</td>
            </tr>
            <tr>
              <td colSpan={2} className="px-4 py-3 text-right text-gray-500">GST</td>
              <td className="px-4 py-3 text-right text-gray-700">₹{order.gstAmount.toLocaleString("en-IN")}</td>
            </tr>
            <tr>
              <td colSpan={2} className="px-4 py-3 text-right font-semibold text-gray-900">Total</td>
              <td className="px-4 py-3 text-right font-bold text-gray-900 text-base">
                ₹{order.totalAmount.toLocaleString("en-IN")}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Returns */}
      {order.returns.length > 0 && (
        <div className="bg-white rounded-xl border p-5 space-y-3">
          <h2 className="font-semibold text-gray-800 text-sm">Return Requests</h2>
          {order.returns.map((r) => (
            <div key={r.id} className="rounded-lg bg-amber-50 border border-amber-100 p-3 text-sm">
              <p className="font-medium text-amber-800">{r.reason}</p>
              <p className="text-xs text-amber-600 mt-0.5">
                Status: {r.status} · {new Date(r.requestedAt).toLocaleDateString("en-IN")}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Admin Notes */}
      <div className="bg-white rounded-xl border p-5 space-y-3">
        <h2 className="font-semibold text-gray-800 text-sm">Internal Notes</h2>

        {order.notes.map((n) => (
          <div key={n.id} className="rounded-lg bg-gray-50 border border-gray-200 px-3 py-2 text-sm">
            <p className="text-gray-700">{n.note}</p>
            <p className="text-xs text-gray-400 mt-1">
              {n.createdBy} · {new Date(n.createdAt).toLocaleString("en-IN")}
            </p>
          </div>
        ))}

        <div className="flex gap-2">
          <input
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Add internal note…"
            className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          <button
            onClick={handleAddNote}
            disabled={!noteText.trim() || savingNote}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-50 transition"
          >
            {savingNote ? "Adding…" : "Add"}
          </button>
        </div>
      </div>
    </div>
  );
}
