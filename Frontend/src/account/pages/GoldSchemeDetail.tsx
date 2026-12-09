import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  getSchemeById,
  type GoldScheme,
  type GoldSchemeInstalment,
} from "../../services/goldSchemeApi";

const STATUS_COLOUR: Record<string, string> = {
  Active: "text-green-700 bg-green-50 border-green-200",
  Matured: "text-blue-700 bg-blue-50 border-blue-200",
  Redeemed: "text-gray-600 bg-gray-100 border-gray-200",
  Cancelled: "text-red-700 bg-red-50 border-red-200",
  Defaulted: "text-orange-700 bg-orange-50 border-orange-200",
};

const INSTALMENT_COLOUR: Record<string, string> = {
  Paid: "text-green-700 bg-green-50",
  Pending: "text-amber-700 bg-amber-50",
  Overdue: "text-red-700 bg-red-50",
  Upcoming: "text-gray-500 bg-gray-50",
};

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function GoldSchemeDetail() {
  const { schemeId } = useParams<{ schemeId: string }>();
  const [scheme, setScheme] = useState<GoldScheme | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!schemeId) return;
    getSchemeById(schemeId)
      .then(setScheme)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [schemeId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 animate-pulse space-y-4">
        <div className="h-8 w-48 bg-gray-100 rounded" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 bg-gray-100 rounded-xl" />
        ))}
      </div>
    );
  }

  if (!scheme) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-sm text-gray-500">
        Scheme not found.{" "}
        <Link to="/account/gold-scheme" className="underline">
          Back
        </Link>
      </div>
    );
  }

  const paidCount = scheme.instalments.filter((i) => i.status === "Paid").length;
  const totalTarget = scheme.monthlyAmount * scheme.durationMonths;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* Back */}
      <Link
        to="/account/gold-scheme"
        className="text-xs text-gray-500 hover:text-gray-700 mb-6 inline-flex items-center gap-1"
      >
        ← My Schemes
      </Link>

      {/* Header */}
      <div className="flex items-start justify-between gap-4 mt-4 mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Gold Savings Scheme
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">#{scheme.schemeNumber}</p>
        </div>
        <span
          className={`rounded-full border px-3 py-0.5 text-xs font-medium flex-shrink-0 ${
            STATUS_COLOUR[scheme.status] ?? "text-gray-700 bg-gray-100 border-gray-200"
          }`}
        >
          {scheme.status}
        </span>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: "Monthly amount", value: fmt(scheme.monthlyAmount) },
          { label: "Total paid", value: fmt(scheme.totalPaid) },
          {
            label: "Instalments",
            value: `${paidCount} / ${scheme.durationMonths}`,
          },
          {
            label: "Redeemable value",
            value: fmt(scheme.redeemableAmount),
            highlight: true,
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-xl border p-4 ${
              card.highlight
                ? "border-amber-200 bg-amber-50"
                : "border-gray-200 bg-white"
            }`}
          >
            <p className="text-xs text-gray-500 mb-1">{card.label}</p>
            <p
              className={`text-lg font-bold ${
                card.highlight ? "text-amber-700" : "text-gray-900"
              }`}
            >
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Bonus info */}
      {scheme.bonusMonths > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 mb-8">
          🎁 On completion you receive a bonus of{" "}
          <strong>{fmt(scheme.bonusAmount)}</strong> ({scheme.bonusMonths} free
          month{scheme.bonusMonths > 1 ? "s" : ""}).
        </div>
      )}

      {/* Instalment Calendar */}
      <h2 className="text-base font-semibold text-gray-900 mb-4">
        Instalment Calendar
      </h2>

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="grid grid-cols-5 bg-gray-50 border-b border-gray-200 px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
          <span>#</span>
          <span>Due Date</span>
          <span>Amount</span>
          <span>Status</span>
          <span>Paid On</span>
        </div>
        <div className="divide-y divide-gray-100">
          {scheme.instalments.map((inst: GoldSchemeInstalment) => (
            <div
              key={inst.id}
              className="grid grid-cols-5 items-center px-4 py-3 text-sm"
            >
              <span className="font-medium text-gray-700">{inst.instalmentNumber}</span>
              <span className="text-gray-600">
                {new Date(inst.dueDate).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              <span className="font-medium text-gray-800">{fmt(inst.amount)}</span>
              <span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    INSTALMENT_COLOUR[inst.status] ?? "text-gray-500 bg-gray-50"
                  }`}
                >
                  {inst.status}
                </span>
              </span>
              <span className="text-gray-500 text-xs">
                {inst.paidAt
                  ? new Date(inst.paidAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })
                  : "—"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Total row */}
      <div className="mt-4 flex justify-between text-sm font-semibold text-gray-900 border-t pt-4">
        <span>Total ({scheme.durationMonths} instalments)</span>
        <span>{fmt(totalTarget)}</span>
      </div>

      {scheme.status === "Matured" && (
        <div className="mt-8 rounded-xl border border-green-200 bg-green-50 p-6 text-center">
          <div className="text-4xl mb-3">🏆</div>
          <p className="text-base font-semibold text-green-900 mb-2">
            Your scheme has matured!
          </p>
          <p className="text-sm text-green-800 mb-4">
            Your redeemable amount of <strong>{fmt(scheme.redeemableAmount)}</strong> is
            ready. Visit our store or call us to redeem it towards your purchase.
          </p>
          <a
            href="tel:+919876543210"
            className="inline-block rounded-lg bg-green-700 px-6 py-3 text-sm font-medium text-white hover:bg-green-800 transition"
          >
            Call to Redeem
          </a>
        </div>
      )}
    </div>
  );
}
