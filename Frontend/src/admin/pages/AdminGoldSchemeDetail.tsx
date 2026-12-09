import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAdminSchemeById,
  markInstalmentPaid,
  matureScheme,
  redeemScheme,
  cancelScheme,
  type AdminGoldScheme,
  type AdminSchemeInstalment,
} from "../services/adminGoldSchemeApi";

type SchemeWithInstalments = AdminGoldScheme & { instalments: AdminSchemeInstalment[] };

const STATUS_COLOUR: Record<string, string> = {
  Active: "bg-green-100 text-green-700",
  Matured: "bg-amber-100 text-amber-700",
  Redeemed: "bg-blue-100 text-blue-700",
  Cancelled: "bg-red-100 text-red-700",
};

export default function AdminGoldSchemeDetail() {
  const { schemeId } = useParams<{ schemeId: string }>();
  const navigate = useNavigate();
  const [scheme, setScheme] = useState<SchemeWithInstalments | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);
  const [redeemNotes, setRedeemNotes] = useState("");
  const [showRedeem, setShowRedeem] = useState(false);
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (!schemeId) return;
    getAdminSchemeById(schemeId)
      .then(setScheme)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [schemeId]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handlePay = async (instalment: AdminSchemeInstalment) => {
    if (!schemeId) return;
    setWorking(true);
    try {
      await markInstalmentPaid(schemeId, instalment.id);
      setScheme((s) =>
        s
          ? {
              ...s,
              paidInstalmentsCount: s.paidInstalmentsCount + 1,
              totalPaid: s.totalPaid + instalment.amount,
              instalments: s.instalments.map((i) =>
                i.id === instalment.id ? { ...i, paidAt: new Date().toISOString() } : i
              ),
            }
          : s
      );
      showToast(`Instalment #${instalment.instalmentNumber} marked paid ✓`);
    } catch {
      showToast("Failed to mark paid");
    } finally {
      setWorking(false);
    }
  };

  const handleMature = async () => {
    if (!schemeId) return;
    setWorking(true);
    try {
      await matureScheme(schemeId);
      setScheme((s) => s ? { ...s, status: "Matured" } : s);
      showToast("Scheme marked as Matured ✓");
    } catch {
      showToast("Failed to mature scheme");
    } finally {
      setWorking(false);
    }
  };

  const handleRedeem = async () => {
    if (!schemeId) return;
    setWorking(true);
    try {
      await redeemScheme(schemeId, redeemNotes || undefined);
      setScheme((s) => s ? { ...s, status: "Redeemed" } : s);
      setShowRedeem(false);
      showToast("Scheme redeemed ✓");
    } catch {
      showToast("Failed to redeem");
    } finally {
      setWorking(false);
    }
  };

  const handleCancel = async () => {
    if (!schemeId || !cancelReason.trim()) return;
    setWorking(true);
    try {
      await cancelScheme(schemeId, cancelReason);
      setScheme((s) => s ? { ...s, status: "Cancelled" } : s);
      setShowCancel(false);
      showToast("Scheme cancelled");
    } catch {
      showToast("Failed to cancel");
    } finally {
      setWorking(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[1, 2].map((i) => <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-32" />)}
      </div>
    );
  }

  if (!scheme) return <div className="p-6 text-center text-gray-500">Scheme not found.</div>;

  const pct = Math.min(100, (scheme.paidInstalmentsCount / scheme.durationMonths) * 100);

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
          <button onClick={() => navigate("/admin/gold-schemes")} className="text-gray-400 hover:text-gray-600">← Back</button>
          <div>
            <h1 className="text-xl font-bold text-gray-900 font-mono">{scheme.schemeNumber}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOUR[scheme.status] ?? "bg-gray-100 text-gray-600"}`}>
              {scheme.status}
            </span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          {scheme.status === "Active" && scheme.paidInstalmentsCount >= scheme.durationMonths && (
            <button onClick={handleMature} disabled={working}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition">
              Mark Matured
            </button>
          )}
          {scheme.status === "Matured" && (
            <button onClick={() => setShowRedeem(true)}
              className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition">
              Redeem
            </button>
          )}
          {(scheme.status === "Active" || scheme.status === "Matured") && (
            <button onClick={() => setShowCancel(true)}
              className="rounded-lg border border-red-300 text-red-600 px-4 py-2 text-sm hover:bg-red-50 transition">
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Monthly", value: `₹${scheme.monthlyAmount.toLocaleString("en-IN")}` },
          { label: "Total Paid", value: `₹${scheme.totalPaid.toLocaleString("en-IN")}` },
          { label: "Target", value: `₹${scheme.targetAmount.toLocaleString("en-IN")}` },
          { label: "Bonus", value: `₹${scheme.bonusAmount.toLocaleString("en-IN")}` },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border p-4">
            <p className="text-xs text-gray-500 mb-1">{s.label}</p>
            <p className="text-lg font-bold text-gray-900">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Customer + Progress */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white rounded-xl border p-5 space-y-2">
          <h2 className="font-semibold text-gray-800 text-sm">Customer</h2>
          <p className="font-medium text-gray-900">{scheme.customerName}</p>
          <p className="text-sm text-gray-500">{scheme.customerPhone}</p>
          <p className="text-sm text-gray-500">Plan: {scheme.planName}</p>
          <p className="text-xs text-gray-400">
            {new Date(scheme.startDate).toLocaleDateString("en-IN")} →{" "}
            {new Date(scheme.maturityDate).toLocaleDateString("en-IN")}
          </p>
        </div>
        <div className="bg-white rounded-xl border p-5 space-y-3">
          <h2 className="font-semibold text-gray-800 text-sm">Progress</h2>
          <div>
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>{scheme.paidInstalmentsCount} paid</span>
              <span>{scheme.durationMonths} total</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-amber-500 rounded-full transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1 text-right">{pct.toFixed(0)}% complete</p>
          </div>
        </div>
      </div>

      {/* Instalments */}
      <div className="bg-white rounded-xl border overflow-hidden">
        <div className="px-5 py-4 border-b">
          <h2 className="font-semibold text-gray-800 text-sm">Instalments</h2>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
            <tr>
              <th className="px-4 py-2 text-left">#</th>
              <th className="px-4 py-2 text-left">Due Date</th>
              <th className="px-4 py-2 text-right">Amount</th>
              <th className="px-4 py-2 text-left">Paid At</th>
              <th className="px-4 py-2 text-left">Ref</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {scheme.instalments.map((inst) => (
              <tr key={inst.id} className={inst.paidAt ? "bg-green-50/30" : ""}>
                <td className="px-4 py-2 text-gray-700 font-medium">{inst.instalmentNumber}</td>
                <td className="px-4 py-2 text-gray-600">
                  {new Date(inst.dueDate).toLocaleDateString("en-IN")}
                </td>
                <td className="px-4 py-2 text-right font-medium text-gray-900">
                  ₹{inst.amount.toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-2 text-xs text-gray-500">
                  {inst.paidAt
                    ? new Date(inst.paidAt).toLocaleDateString("en-IN")
                    : "—"}
                </td>
                <td className="px-4 py-2 text-xs font-mono text-gray-400">{inst.paymentRef || "—"}</td>
                <td className="px-4 py-2">
                  {!inst.paidAt && scheme.status === "Active" && (
                    <button
                      onClick={() => handlePay(inst)}
                      disabled={working}
                      className="rounded-lg bg-amber-600 px-3 py-1 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50 transition"
                    >
                      Mark Paid
                    </button>
                  )}
                  {inst.paidAt && (
                    <span className="text-green-600 text-xs">✓ Paid</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Redeem modal */}
      {showRedeem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Redeem Scheme</h2>
            <p className="text-sm text-gray-600">
              Total redeemable: ₹{(scheme.totalPaid + scheme.bonusAmount).toLocaleString("en-IN")} (incl. ₹{scheme.bonusAmount.toLocaleString("en-IN")} bonus)
            </p>
            <textarea
              rows={3}
              value={redeemNotes}
              onChange={(e) => setRedeemNotes(e.target.value)}
              placeholder="Redemption notes (optional)…"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
            />
            <div className="flex gap-3">
              <button onClick={handleRedeem} disabled={working}
                className="flex-1 rounded-lg bg-green-600 py-2.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50 transition">
                {working ? "Processing…" : "Confirm Redeem"}
              </button>
              <button onClick={() => setShowRedeem(false)}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cancel modal */}
      {showCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900">Cancel Scheme</h2>
            <input
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Reason for cancellation *"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <div className="flex gap-3">
              <button onClick={handleCancel} disabled={working || !cancelReason.trim()}
                className="flex-1 rounded-lg bg-red-600 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition">
                {working ? "Cancelling…" : "Confirm Cancel"}
              </button>
              <button onClick={() => setShowCancel(false)}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-600 hover:bg-gray-50 transition">
                Back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
