import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getAdminCustomOrders,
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

const ALL_STATUSES: CustomOrderStatus[] = [
  "Submitted","UnderReview","PendingCustomerInput","Quoted","QuoteAccepted",
  "AdvancePaid","InProduction","ReadyForApproval","ApprovedByCustomer","Fulfilled","Cancelled",
];

export default function AdminCustomOrders() {
  const [orders, setOrders] = useState<AdminCustomOrder[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 25;

  useEffect(() => {
    setLoading(true);
    getAdminCustomOrders({
      search: search || undefined,
      status: status || undefined,
      page,
      pageSize,
    })
      .then((d) => { setOrders(d.items); setTotal(d.total); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, status, page]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Custom Orders</h1>
        <p className="text-sm text-gray-500">{total} requests</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 bg-white rounded-xl border p-4">
        <input
          type="text"
          placeholder="Search customer or request #…"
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
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading…</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p className="text-4xl mb-3">✏️</p>
            <p className="font-medium">No custom orders found</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Request</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Product Type</th>
                <th className="px-4 py-3 text-left">Budget</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Quote</th>
                <th className="px-4 py-3 text-left">Date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-700 font-medium">
                    {o.requestNumber}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{o.customerName}</p>
                    <p className="text-xs text-gray-400">{o.customerPhone}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{o.productType}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {o.budgetMin && o.budgetMax
                      ? `₹${o.budgetMin.toLocaleString("en-IN")} – ₹${o.budgetMax.toLocaleString("en-IN")}`
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOUR[o.status as CustomOrderStatus]}`}>
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">
                    {o.quoteAmount ? `₹${o.quoteAmount.toLocaleString("en-IN")}` : "—"}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400 whitespace-nowrap">
                    {new Date(o.createdAt).toLocaleDateString("en-IN", {
                      day: "2-digit", month: "short", year: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/admin/custom-orders/${o.id}`}
                      className="text-amber-600 hover:text-amber-800 font-medium text-xs"
                    >
                      Review →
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
                className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-gray-50">← Prev</button>
              <button disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40 hover:bg-gray-50">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
