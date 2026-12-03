import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getMySchemes,
  type GoldScheme,
} from "../../services/goldSchemeApi";

const STATUS_COLOUR: Record<string, string> = {
  Active: "text-green-700 bg-green-50 border-green-200",
  Matured: "text-blue-700 bg-blue-50 border-blue-200",
  Redeemed: "text-gray-600 bg-gray-100 border-gray-200",
  Cancelled: "text-red-700 bg-red-50 border-red-200",
  Defaulted: "text-orange-700 bg-orange-50 border-orange-200",
};

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function ProgressBar({ paid, total }: { paid: number; total: number }) {
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-500 mb-1">
        <span>Paid: {fmt(paid)}</span>
        <span>Target: {fmt(total)}</span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div
          className="h-full rounded-full bg-amber-500 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-xs text-gray-400 mt-1 text-right">{pct}% complete</p>
    </div>
  );
}

export default function GoldSchemePage() {
  const [schemes, setSchemes] = useState<GoldScheme[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMySchemes()
      .then(setSchemes)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-40" />
        ))}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-semibold text-gray-900">Gold Savings Scheme</h1>
      </div>
      <p className="text-sm text-gray-500 mb-8">
        Save monthly in gold — earn a bonus instalment when you complete your tenure.
      </p>

      {schemes.length === 0 ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-10 text-center">
          <div className="text-5xl mb-5">🪙</div>
          <h2 className="text-lg font-semibold text-amber-900 mb-2">
            Start Your Gold Savings Journey
          </h2>
          <p className="text-sm text-amber-800 max-w-sm mx-auto mb-6">
            Join our Gold Savings Scheme — pay monthly instalments and receive
            a bonus month's worth of gold at maturity.
          </p>
          <a
            href="tel:+919876543210"
            className="inline-block rounded-lg bg-amber-600 px-6 py-3 text-sm font-medium text-white hover:bg-amber-700 transition"
          >
            Call to Enrol
          </a>
        </div>
      ) : (
        <div className="space-y-5">
          {schemes.map((scheme) => {
            const totalTarget =
              scheme.monthlyAmount * scheme.durationMonths;
            return (
              <Link
                key={scheme.id}
                to={`/account/gold-scheme/${scheme.id}`}
                className="block rounded-xl border border-gray-200 bg-white p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <p className="text-xs text-gray-500 font-medium mb-0.5">
                      Scheme #{scheme.schemeNumber}
                    </p>
                    <p className="text-lg font-semibold text-gray-900">
                      {fmt(scheme.monthlyAmount)} / month
                    </p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {scheme.durationMonths}-month tenure
                      {scheme.bonusMonths > 0 &&
                        ` + ${scheme.bonusMonths} bonus month`}
                    </p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-0.5 text-xs font-medium flex-shrink-0 ${
                      STATUS_COLOUR[scheme.status] ??
                      "text-gray-700 bg-gray-100 border-gray-200"
                    }`}
                  >
                    {scheme.status}
                  </span>
                </div>

                <ProgressBar paid={scheme.totalPaid} total={totalTarget} />

                <div className="mt-4 grid grid-cols-3 gap-4 text-center border-t border-gray-100 pt-4">
                  <div>
                    <p className="text-xs text-gray-500">Started</p>
                    <p className="text-sm font-medium text-gray-800">
                      {new Date(scheme.startDate).toLocaleDateString("en-IN", {
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Matures</p>
                    <p className="text-sm font-medium text-gray-800">
                      {new Date(scheme.expectedEndDate).toLocaleDateString("en-IN", {
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Redeemable</p>
                    <p className="text-sm font-semibold text-amber-700">
                      {fmt(scheme.redeemableAmount)}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
