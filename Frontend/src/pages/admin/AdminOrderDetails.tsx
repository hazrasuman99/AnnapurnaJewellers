import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

const ORDER_API = "http://localhost:5065";
const PAYMENT_API = "http://localhost:5231";

type OrderItem = {
  productName: string;
  quantity: number;
  itemTotal: number;
};

type Address = {
  recipientName: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
};

type OrderDetails = {
  orderId: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
  shippingAddress: Address;
};

type PaymentInfo = {
  paymentId: string;
  paymentReference: string;
  method: string;
  provider: string;
  status: string;
  amount: number;
  createdAt: string;
  paidAt: string | null;
  completedAt: string | null;
};

type AdminNote = {
  id: string;
  note: string;
  createdBy: string;
  createdAt: string;
};

/* -------------------------
   Allowed forward transitions
-------------------------- */
const NEXT_STATUS: Record<string, string> = {
  Paid: "Processing",
  Processing: "Shipped",
  Shipped: "Delivered",
};

export default function AdminOrderDetails() {
  const { orderId } = useParams<{ orderId: string }>();

  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [payments, setPayments] = useState<PaymentInfo[]>([]);
  const [notes, setNotes] = useState<AdminNote[]>([]);
  const [newNote, setNewNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  /* Delivery override */
  const [newDeliveryDate, setNewDeliveryDate] = useState("");
  const [deliveryReason, setDeliveryReason] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);

  /* -------------------------
     Load order details
  -------------------------- */
  useEffect(() => {
    fetch(`${ORDER_API}/api/admin/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error();
        return res.json();
      })
      .then(setOrder)
      .catch(() => setError("Unable to load order"))
      .finally(() => setLoading(false));
  }, [orderId]);

  /* -------------------------
     Load payment info
  -------------------------- */
  useEffect(() => {
    if (!orderId) return;

    fetch(`${PAYMENT_API}/api/payments/by-order/${orderId}`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then(setPayments)
      .catch(() => setPayments([]));
  }, [orderId]);

  /* -------------------------
     Load admin notes
  -------------------------- */
  useEffect(() => {
    if (!orderId) return;

    fetch(`${ORDER_API}/api/admin/orders/${orderId}/notes`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((res) => (res.ok ? res.json() : []))
      .then(setNotes)
      .catch(() => setNotes([]));
  }, [orderId]);

  /* -------------------------
     Add admin note
  -------------------------- */
  const handleAddNote = async () => {
    if (!newNote.trim()) return;

    try {
      setActionLoading(true);

      const res = await fetch(
        `${ORDER_API}/api/admin/orders/${orderId}/notes`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ note: newNote }),
        },
      );

      if (!res.ok) throw new Error();

      setNewNote("");
      const updated = await res.json();
      setNotes(updated);
    } catch {
      alert("Failed to add note");
    } finally {
      setActionLoading(false);
    }
  };

  /* -------------------------
     Advance order status
  -------------------------- */
  const handleAdvanceStatus = async () => {
    if (!order) return;

    const nextStatus = NEXT_STATUS[order.status];
    if (!nextStatus) return;

    if (!confirm(`Mark order as ${nextStatus}?`)) return;

    try {
      setActionLoading(true);

      const res = await fetch(
        `${ORDER_API}/api/admin/orders/${order.orderId}/status`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      if (!res.ok) throw new Error();

      window.location.reload();
    } catch {
      alert("Failed to update order status");
    } finally {
      setActionLoading(false);
    }
  };

  /* -------------------------
     Delivery override
  -------------------------- */
  const handleExtendDelivery = async () => {
    if (!newDeliveryDate || !deliveryReason) {
      alert("Date & reason required");
      return;
    }

    try {
      setActionLoading(true);

      const res = await fetch(
        `${ORDER_API}/api/admin/orders/${orderId}/extend-delivery`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
          body: JSON.stringify({
            newDeliveryDate,
            reason: deliveryReason,
            notifyCustomer,
          }),
        },
      );

      if (!res.ok) throw new Error();

      window.location.reload();
    } catch {
      alert("Failed to update delivery date");
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <p>Loading order…</p>;
  if (error || !order) return <p className="text-red-600">{error}</p>;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Link to="/admin/orders" className="text-sm text-blue-600">
        ← Back to Orders
      </Link>

      <h1 className="text-2xl font-bold">Order {order.orderNumber}</h1>

      {/* Order Summary */}
      <div className="border rounded p-4 space-y-3">
        {order.status === "PendingCODConfirmation" && (
          <button
            onClick={async () => {
              await fetch(
                `${ORDER_API}/api/admin/orders/${order.orderId}/confirm-cod`,
                {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${localStorage.getItem("token")}`,
                  },
                },
              );
              window.location.reload();
            }}
            className="rounded bg-green-600 px-4 py-2 text-sm text-white"
          >
            Confirm COD Order
          </button>
        )}

        <p>
          Status: <b>{order.status}</b>
        </p>
        <p>Total: ₹{order.totalAmount}</p>
        <p>Created: {new Date(order.createdAt).toLocaleString()}</p>

        {/* ✅ CONFIRM + SEND PAYMENT LINK */}
        {order.status === "PendingConfirmation" && (
          <button
            onClick={async () => {
              try {
                setActionLoading(true);

                const res = await fetch(
                  `${ORDER_API}/api/admin/orders/${order.orderId}/confirm`,
                  {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                  },
                );

                if (!res.ok) throw new Error();

                const data = await res.json();

                if (data.paymentUrl) {
                  await navigator.clipboard.writeText(data.paymentUrl);
                  alert("Order confirmed. Payment link copied to clipboard.");
                } else {
                  alert("Order confirmed. Payment enabled.");
                }

                window.location.reload();
              } catch {
                alert("Failed to confirm order");
              } finally {
                setActionLoading(false);
              }
            }}
            className="rounded bg-green-700 px-4 py-2 text-sm text-white"
          >
            Confirm Design & Send Payment Link
          </button>
        )}

        {/* 🔁 RESEND PAYMENT LINK */}
        {order.status === "PaymentPending" && (
          <button
            onClick={async () => {
              try {
                const res = await fetch(
                  `${ORDER_API}/api/admin/orders/${order.orderId}/resend-payment-link`,
                  {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                  },
                );

                if (!res.ok) throw new Error();

                const data = await res.json();
                await navigator.clipboard.writeText(data.paymentUrl);

                alert("Payment link copied to clipboard");
              } catch {
                alert("Failed to resend payment link");
              }
            }}
            className="rounded bg-indigo-600 px-4 py-2 text-sm text-white"
          >
            Resend Payment Link
          </button>
        )}
      </div>

      {/* Admin Notes */}
      <div className="border rounded p-4 space-y-3 bg-white">
        <h3 className="font-semibold">Admin Notes</h3>

        <textarea
          value={newNote}
          onChange={(e) => setNewNote(e.target.value)}
          rows={3}
          placeholder="Internal note (COD call, delay reason, etc.)"
          className="w-full rounded border px-3 py-2 text-sm"
        />

        <button
          onClick={handleAddNote}
          disabled={actionLoading}
          className="rounded bg-gray-900 px-4 py-2 text-sm text-white"
        >
          Add Note
        </button>

        {notes.map((n) => {
          const isSystem = n.createdBy === "SYSTEM";

          return (
            <div
              key={n.id}
              className={`rounded border p-3 text-sm ${
                isSystem
                  ? "bg-gray-100 border-gray-300 text-gray-700"
                  : "bg-white border-gray-200"
              }`}
            >
              <p className="flex items-start gap-2">
                {isSystem && <span className="text-lg">🕒</span>}
                <span>{n.note}</span>
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {isSystem ? "System" : n.createdBy} ·{" "}
                {new Date(n.createdAt).toLocaleString()}
              </p>
            </div>
          );
        })}
      </div>

      {/* Progress */}
      {NEXT_STATUS[order.status] && (
        <button
          onClick={handleAdvanceStatus}
          className="rounded bg-gray-900 px-4 py-2 text-sm text-white"
        >
          Mark as {NEXT_STATUS[order.status]}
        </button>
      )}

      {/* Delivery Override */}
      {order.status !== "Delivered" && (
        <div className="border rounded p-4 space-y-3">
          <h3 className="font-semibold">Delivery Date Override</h3>

          <input
            type="date"
            value={newDeliveryDate}
            onChange={(e) => setNewDeliveryDate(e.target.value)}
            className="w-full rounded border px-3 py-2 text-sm"
          />

          <textarea
            value={deliveryReason}
            onChange={(e) => setDeliveryReason(e.target.value)}
            rows={3}
            placeholder="Reason"
            className="w-full rounded border px-3 py-2 text-sm"
          />

          <label className="flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={notifyCustomer}
              onChange={(e) => setNotifyCustomer(e.target.checked)}
            />
            Notify customer
          </label>

          <button
            onClick={handleExtendDelivery}
            className="rounded bg-indigo-600 px-4 py-2 text-sm text-white"
          >
            Update Delivery Date
          </button>
        </div>
      )}
    </div>
  );
}
