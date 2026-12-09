import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminOrdersFiltered,
  bulkUpdateStatus,
  type AdminOrderListItem,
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

const ALL_STATUSES: AdminOrderStatus[] = [
  "Pending","PaymentPending","Confirmed","Processing","Shipped",
  "Delivered","Cancelled","Refunded","ReturnRequested","Returned",
];

export default function AdminOrderList() {
  const [orders, setOrders] = useState<AdminOrderListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);
  const pageSize = 25;

  useEffect(() => {
    setLoading(true);
    getAdminOrdersFiltered({
      search: search || undefined,
      status: status || undefined,
      paymentMethod: paymentMethod || undefined,
      page,
      pageSize,
    })
      .then((d) => { setOrders(d.items); setTotal(d.total); setSelected(new Set()); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, status, paymentMethod, page]);

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selected.size === orders.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(orders.map((o) => o.id)));
    }
  };

  const handleBulkUpdate = async () => {
    if (!bulkStatus || selected.size === 0) return;
    setBulkLoading(true);
    try {
      await bulkUpdateStatus(Array.from(selected), bulkStatus);
      setOrders((prev) =>
        prev.map((o) =>
          selected.has(o.id) ? { ...o, status: bulkStatus as AdminOrderStatus } : o
        )
      );
      setSelected(new Set());
      setBulkStatus("");
    } catch {}
    finally { setBulkLoading(false); }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">Orders</h1>
        <p className="text-sm text-gray-500">{total} total orders</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 bg-white rounded-xl border p-4">
        <input
          type="text"
          placeholder="Search order # or customer…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          className="flex-1 min-w-48 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="">All Statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={paymentMethod}
          onChange={(e) => { setPaymentMethod(e.target.value); setPage(1); }}
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          <option value="">All Payments</option>
          <option value="Razorpay">Razorpay</option>
          <option value="COD">COD</option>
          <option value="GoldScheme">Gold Scheme</option>
        </select>
      </div>

      {/* Bulk actions */}
      {selected.size > 0 && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <span className="text-sm text-amber-800 font-medium">{selected.size} selected</span>
          <select
            value={bulkStatus}
            onChange={(e) => setBulkStatus(e.target.value)}
            className="rounded-lg border border-amber-300 px-3 py-1.5 text-sm focus:outline-none"
          >
            <option value="">— Bulk change status —</option>
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button
            onClick={handleBulkUpdate}
            disabled={!bulkStatus || bulkLoading}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
          >
            {bulkLoading ? "Updating…" : "Apply"}
          </button>
          <button onClick={() => setSelected(new Set())} className="ml-auto text-xs text-gray-500 hover:text-gray-700">
            Clear
          </button>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading…</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p className="text-4xl mb-3">📦</p>
            <p className="font-medium">No orders found</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="pl-4 py-3">
                  <input
                    type="checkbox"
                    checked={selected.size === orders.length && orders.length > 0}
                    onChange={selectAll}
                    className="rounded"
                  />
                </th>
                <th className="px-4 py-3 text-left">Order</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-left">Payment</th>
                <th className="px-4 py-3 text-left">AWB</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="pl-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected.has(o.id)}
                      onChange={() => toggleSelect(o.id)}
                      className="rounded"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 font-mono text-xs">{o.orderNumber}</p>
                    <p className="text-xs text-gray-400">{o.itemCount} item{o.itemCount !== 1 ? "s" : ""}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-800">{o.customerName}</p>
                    <p className="text-xs text-gray-400">{o.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOURS[o.status] ?? "bg-gray-100 text-gray-600"}`}>
                      {o.status}
                    </span>
                    {o.paymentMethod === "COD" && o.isCodConfirmed === false && (
                      <span className="ml-1 rounded-full bg-orange-100 text-orange-700 px-2 py-0.5 text-xs">
                        COD unconfirmed
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">
                    ₹{o.totalAmount.toLocaleString("en-IN")}
                  </td>
                  <td className="px-4 py-3 text-gray-600 text-xs">{o.paymentMethod}</td>
                  <td className="px-4 py-3 text-xs text-gray-500 font-mono">
                    {o.awbCode || "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                    {new Date(o.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit", month: "short", year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <Link to={`/admin/orders/${o.id}`} className="text-amber-600 hover:text-amber-800 font-medium text-xs">
                      View →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t px-4 py-3">
            <p className="text-xs text-gray-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-gray-50">
                ← Prev
              </button>
              <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-gray-50">
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
