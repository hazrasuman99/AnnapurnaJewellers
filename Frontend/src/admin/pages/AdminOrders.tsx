import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getAdminOrders } from "../services/adminApi";
import type { AdminOrderListItem } from "../types/adminOrder";
import { STATUS_LABEL, STATUS_COLOUR } from "../types/adminOrder";

const FILTER_STATUSES = [
  "All",
  "PendingConfirmation",
  "PendingCODConfirmation",
  "PaymentPending",
  "PaymentFailed",
  "Paid",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2 });
}

export default function AdminOrders() {
  const [orders, setOrders] = useState<AdminOrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("All");
  const [search, setSearch] = useState("");

  useEffect(() => {
    getAdminOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, []);

  const filtered = orders.filter((o) => {
    const matchStatus = filterStatus === "All" || o.status === filterStatus;
    const matchSearch =
      !search ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.userId.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  if (loading) {
    return (
      <div className="p-8 space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="animate-pulse h-14 rounded-lg bg-gray-100" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Orders</h1>
        <span className="text-sm text-gray-500">{filtered.length} orders</span>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          placeholder="Search by order # or user ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
        >
          {FILTER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s === "All" ? "All Statuses" : (STATUS_LABEL[s] ?? s)}
            </option>
          ))}
        </select>
      </div>

      {/* Action-required callouts */}
      {(() => {
        const needsAction = orders.filter(
          (o) =>
            o.status === "PendingCODConfirmation" ||
            o.status === "PendingConfirmation"
        );
        if (needsAction.length === 0) return null;
        return (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-900 mb-2">
              ⚠️ {needsAction.length} order{needsAction.length > 1 ? "s" : ""} need your attention
            </p>
            <ul className="space-y-1">
              {needsAction.map((o) => (
                <li key={o.orderId} className="text-sm text-amber-800">
                  <Link
                    to={`/admin/orders/${o.orderId}`}
                    className="underline font-medium"
                  >
                    {o.orderNumber}
                  </Link>{" "}
                  — {STATUS_LABEL[o.status] ?? o.status}
                </li>
              ))}
            </ul>
          </div>
        );
      })()}

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center text-gray-500 text-sm">
          No orders match your filter.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="min-w-full divide-y divide-gray-100 text-sm">
            <thead className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <tr>
                <th className="px-5 py-3 text-left">Order #</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-left">Amount</th>
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-5 py-3 text-left">Exchange</th>
                <th className="px-5 py-3 text-left"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((order) => {
                const needsAction =
                  order.status === "PendingCODConfirmation" ||
                  order.status === "PendingConfirmation";

                return (
                  <tr
                    key={order.orderId}
                    className={needsAction ? "bg-amber-50/40" : "hover:bg-gray-50"}
                  >
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {order.orderNumber}
                      {order.isExchangeOrder && (
                        <span className="ml-2 text-xs text-indigo-600 font-medium">
                          Exchange
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOUR[order.status] ?? "bg-gray-100 text-gray-700"}`}
                      >
                        {needsAction && (
                          <span className="mr-1">⚠️</span>
                        )}
                        {STATUS_LABEL[order.status] ?? order.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-medium text-gray-900">
                      {fmt(order.totalAmount)}
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      {order.isExchangeOrder ? "Yes" : "—"}
                    </td>
                    <td className="px-5 py-4">
                      <Link
                        to={`/admin/orders/${order.orderId}`}
                        className="text-sm font-medium text-gray-900 underline"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
