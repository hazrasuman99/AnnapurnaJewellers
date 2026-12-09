import { useEffect, useState } from "react";
import {
  getAdminGoldSchemes,
  enrolCustomer,
  type AdminGoldScheme,
} from "../services/adminGoldSchemeApi";
import { Link } from "react-router-dom";
import CloseButton from "../../components/ui/CloseButton";

const STATUS_COLOUR: Record<string, string> = {
  Active: "bg-green-100 text-green-700",
  Matured: "bg-amber-100 text-amber-700",
  Redeemed: "bg-blue-100 text-blue-700",
  Cancelled: "bg-red-100 text-red-700",
};

const PLANS = ["Monthly Gold", "Monthly Silver", "Flexible Gold"];
const DURATIONS = [6, 11, 12, 24];

export default function AdminGoldSchemes() {
  const [schemes, setSchemes] = useState<AdminGoldScheme[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  // Enrol modal
  const [showEnrol, setShowEnrol] = useState(false);
  const [enrolPhone, setEnrolPhone] = useState("");
  const [enrolPlan, setEnrolPlan] = useState(PLANS[0]);
  const [enrolMonthly, setEnrolMonthly] = useState(1000);
  const [enrolDuration, setEnrolDuration] = useState(11);
  const [enrolDate, setEnrolDate] = useState(new Date().toISOString().slice(0, 10));
  const [enrolLoading, setEnrolLoading] = useState(false);

  const pageSize = 20;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    setLoading(true);
    getAdminGoldSchemes({ search: search || undefined, status: status || undefined, page, pageSize })
      .then((d) => { setSchemes(d.items); setTotal(d.total); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [search, status, page]);

  const handleEnrol = async () => {
    setEnrolLoading(true);
    try {
      const scheme = await enrolCustomer({
        customerPhone: enrolPhone,
        planName: enrolPlan,
        monthlyAmount: enrolMonthly,
        durationMonths: enrolDuration,
        startDate: enrolDate,
      });
      setSchemes((prev) => [scheme, ...prev]);
      setShowEnrol(false);
      showToast("Customer enrolled successfully ✓");
    } catch (e) {
      const msg = (e as { response?: { data?: { error?: string } } }).response?.data?.error;
      showToast(msg ?? "Failed to enrol customer");
    } finally {
      setEnrolLoading(false);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="p-6 space-y-5">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Gold Savings Schemes</h1>
          <p className="text-sm text-gray-500">{total} total schemes</p>
        </div>
        <button
          onClick={() => setShowEnrol(true)}
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 transition"
        >
          + Enrol Customer
        </button>
      </div>

      {/* Enrol Modal */}
      {showEnrol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Enrol Customer</h2>
              <CloseButton placement="inline" onClick={() => setShowEnrol(false)} />
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Customer Phone *</label>
                <input
                  value={enrolPhone}
                  onChange={(e) => setEnrolPhone(e.target.value)}
                  placeholder="+91XXXXXXXXXX"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Plan *</label>
                <select
                  value={enrolPlan}
                  onChange={(e) => setEnrolPlan(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Monthly Amount (₹)</label>
                  <input
                    type="number"
                    min={100}
                    value={enrolMonthly}
                    onChange={(e) => setEnrolMonthly(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Duration (months)</label>
                  <select
                    value={enrolDuration}
                    onChange={(e) => setEnrolDuration(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {DURATIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Start Date</label>
                <input
                  type="date"
                  value={enrolDate}
                  onChange={(e) => setEnrolDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={handleEnrol}
                disabled={!enrolPhone || enrolLoading}
                className="flex-1 rounded-lg bg-amber-600 py-2.5 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
              >
                {enrolLoading ? "Enrolling…" : "Enrol Customer"}
              </button>
              <button onClick={() => setShowEnrol(false)}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 bg-white rounded-xl border p-4">
        <input
          type="text"
          placeholder="Search customer or scheme #…"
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
          <option value="Active">Active</option>
          <option value="Matured">Matured</option>
          <option value="Redeemed">Redeemed</option>
          <option value="Cancelled">Cancelled</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-400 text-sm">Loading…</div>
        ) : schemes.length === 0 ? (
          <div className="p-12 text-center text-gray-400">
            <p className="text-4xl mb-3">🪙</p>
            <p className="font-medium">No schemes found</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="px-4 py-3 text-left">Scheme</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Plan</th>
                <th className="px-4 py-3 text-center">Progress</th>
                <th className="px-4 py-3 text-right">Total Paid</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Maturity</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {schemes.map((s) => {
                const pct = Math.min(100, (s.paidInstalmentsCount / s.durationMonths) * 100);
                return (
                  <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-gray-700">{s.schemeNumber}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">{s.customerName}</p>
                      <p className="text-xs text-gray-400">{s.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{s.planName}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-500 w-10 text-right">
                          {s.paidInstalmentsCount}/{s.durationMonths}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">
                      ₹{s.totalPaid.toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOUR[s.status] ?? "bg-gray-100 text-gray-600"}`}>
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {new Date(s.maturityDate).toLocaleDateString("en-IN", {
                        day: "2-digit", month: "short", year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <Link to={`/admin/gold-schemes/${s.id}`}
                        className="text-amber-600 hover:text-amber-800 font-medium text-xs">
                        Manage →
                      </Link>
                    </td>
                  </tr>
                );
              })}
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
