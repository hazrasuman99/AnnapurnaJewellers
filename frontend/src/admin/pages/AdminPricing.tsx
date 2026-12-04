import { useEffect, useState } from "react";
import {
  getGoldRateHistory,
  getCategoryMakingCharges,
  updateCategoryMakingCharge,
  type RateHistoryEntry,
  type CategoryMakingCharge,
} from "../services/adminPricingApi";
import { Link } from "react-router-dom";

export default function AdminPricing() {
  const [history, setHistory] = useState<RateHistoryEntry[]>([]);
  const [categories, setCategories] = useState<CategoryMakingCharge[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [mcEdits, setMcEdits] = useState<Record<string, { type: string; value: number }>>({});
  const [savingCat, setSavingCat] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([getGoldRateHistory(days), getCategoryMakingCharges()])
      .then(([h, cats]) => {
        setHistory(h);
        setCategories(cats);
        const edits: Record<string, { type: string; value: number }> = {};
        cats.forEach((c) => {
          edits[c.categoryId] = {
            type: c.defaultMakingChargeType,
            value: c.defaultMakingChargeValue,
          };
        });
        setMcEdits(edits);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [days]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveCategory = async (c: CategoryMakingCharge) => {
    setSavingCat(c.categoryId);
    try {
      await updateCategoryMakingCharge(c.categoryId, {
        defaultMakingChargeType: mcEdits[c.categoryId]?.type ?? c.defaultMakingChargeType,
        defaultMakingChargeValue: mcEdits[c.categoryId]?.value ?? c.defaultMakingChargeValue,
      });
      showToast(`${c.categoryName} making charge updated ✓`);
    } catch {
      showToast("Failed to save");
    } finally {
      setSavingCat(null);
    }
  };

  // Group history by metal+purity for mini sparkline
  const groupedHistory: Record<string, RateHistoryEntry[]> = {};
  history.forEach((h) => {
    const key = `${h.metalName} ${h.purityName}`;
    if (!groupedHistory[key]) groupedHistory[key] = [];
    groupedHistory[key].push(h);
  });

  return (
    <div className="p-6 space-y-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-xl bg-gray-900 text-white px-4 py-2.5 text-sm shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Pricing & Rates</h1>
          <p className="text-sm text-gray-500">Market rates history and category making charge defaults</p>
        </div>
        <Link
          to="/admin/market-rate"
          className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 transition"
        >
          Update Today's Rates →
        </Link>
      </div>

      {/* Rate history */}
      <div className="bg-white rounded-xl border p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Rate History</h2>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>

        {loading ? (
          <div className="animate-pulse h-32 bg-gray-100 rounded-lg" />
        ) : history.length === 0 ? (
          <p className="text-sm text-gray-400">No rate history found.</p>
        ) : (
          <>
            {/* Sparklines per metal/purity combo */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(groupedHistory).map(([key, entries]) => {
                const sorted = [...entries].sort(
                  (a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
                );
                const rates = sorted.map((e) => e.ratePerGram);
                const min = Math.min(...rates);
                const max = Math.max(...rates);
                const range = max - min || 1;
                const latest = rates[rates.length - 1];
                const prev = rates[rates.length - 2];
                const delta = prev ? latest - prev : 0;

                const W = 200, H = 60;
                const pts = rates.map((r, i) => {
                  const x = (i / Math.max(rates.length - 1, 1)) * W;
                  const y = H - ((r - min) / range) * (H - 8) - 4;
                  return `${x},${y}`;
                }).join(" ");

                return (
                  <div key={key} className="rounded-lg border border-gray-100 p-4">
                    <div className="flex items-start justify-between mb-2">
                      <p className="text-sm font-medium text-gray-800">{key}</p>
                      <div className="text-right">
                        <p className="text-sm font-bold text-gray-900">₹{latest.toLocaleString("en-IN")}/g</p>
                        <p className={`text-xs ${delta >= 0 ? "text-green-600" : "text-red-600"}`}>
                          {delta >= 0 ? "▲" : "▼"} ₹{Math.abs(delta).toFixed(2)}
                        </p>
                      </div>
                    </div>
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 60 }}>
                      <polyline
                        points={pts}
                        fill="none"
                        stroke="#D97706"
                        strokeWidth={1.5}
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                );
              })}
            </div>

            {/* Raw table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="px-4 py-2 text-left">Metal / Purity</th>
                    <th className="px-4 py-2 text-right">Rate / g</th>
                    <th className="px-4 py-2 text-left">Recorded By</th>
                    <th className="px-4 py-2 text-left">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[...history]
                    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime())
                    .slice(0, 50)
                    .map((h) => (
                      <tr key={h.id}>
                        <td className="px-4 py-2 text-gray-800">
                          {h.metalName} · {h.purityName}
                        </td>
                        <td className="px-4 py-2 text-right font-medium text-gray-900">
                          ₹{h.ratePerGram.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-2 text-gray-500">{h.recordedBy}</td>
                        <td className="px-4 py-2 text-gray-400 text-xs">
                          {new Date(h.recordedAt).toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Category making charges */}
      <div className="bg-white rounded-xl border p-5 space-y-4">
        <h2 className="font-semibold text-gray-800">Category Making Charge Defaults</h2>
        <p className="text-xs text-gray-500">
          These defaults apply to new variants. Individual variant making charges can be overridden on the product edit page.
        </p>

        {loading ? (
          <div className="animate-pulse h-24 bg-gray-100 rounded-lg" />
        ) : categories.length === 0 ? (
          <p className="text-sm text-gray-400">No categories configured.</p>
        ) : (
          <div className="space-y-3">
            {categories.map((c) => (
              <div key={c.categoryId} className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-100 px-4 py-3">
                <p className="font-medium text-gray-800 w-32 flex-shrink-0">{c.categoryName}</p>
                <select
                  value={mcEdits[c.categoryId]?.type ?? c.defaultMakingChargeType}
                  onChange={(e) =>
                    setMcEdits((prev) => ({
                      ...prev,
                      [c.categoryId]: { ...prev[c.categoryId], type: e.target.value },
                    }))
                  }
                  className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="PerGram">Per Gram</option>
                  <option value="Percent">Percent (%)</option>
                  <option value="Fixed">Fixed (₹)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={mcEdits[c.categoryId]?.value ?? c.defaultMakingChargeValue}
                  onChange={(e) =>
                    setMcEdits((prev) => ({
                      ...prev,
                      [c.categoryId]: { ...prev[c.categoryId], value: Number(e.target.value) },
                    }))
                  }
                  className="w-28 rounded-lg border border-gray-300 px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <button
                  onClick={() => handleSaveCategory(c)}
                  disabled={savingCat === c.categoryId}
                  className="rounded-lg bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-700 disabled:opacity-50 transition"
                >
                  {savingCat === c.categoryId ? "Saving…" : "Save"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
