import { useEffect, useState } from "react";
import {
  getAnalyticsOverview,
  getRevenueChart,
  getTopProducts,
  getOrderFunnel,
  type AnalyticsOverview,
  type RevenuePoint,
  type TopProduct,
  type OrderFunnel,
} from "../services/adminAnalyticsApi";

function StatCard({
  label,
  value,
  sub,
  trend,
}: {
  label: string;
  value: string;
  sub?: string;
  trend?: { pct: number };
}) {
  return (
    <div className="bg-white rounded-xl border p-5 space-y-1">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      {(sub || trend) && (
        <div className="flex items-center gap-2">
          {trend && (
            <span className={`text-xs font-medium ${trend.pct >= 0 ? "text-green-600" : "text-red-600"}`}>
              {trend.pct >= 0 ? "▲" : "▼"} {Math.abs(trend.pct).toFixed(1)}%
            </span>
          )}
          {sub && <span className="text-xs text-gray-400">{sub}</span>}
        </div>
      )}
    </div>
  );
}

function MiniChart({ points }: { points: RevenuePoint[] }) {
  if (points.length < 2) return null;
  const revenues = points.map((p) => p.revenue);
  const min = Math.min(...revenues);
  const max = Math.max(...revenues);
  const range = max - min || 1;
  const W = 600, H = 100;
  const ptStr = revenues.map((r, i) => {
    const x = (i / (revenues.length - 1)) * W;
    const y = H - ((r - min) / range) * (H - 10) - 5;
    return `${x},${y}`;
  }).join(" ");

  const areaStr = `0,${H} ${ptStr} ${W},${H}`;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ height: 100 }} preserveAspectRatio="none">
      <defs>
        <linearGradient id="rev-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#D97706" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={areaStr} fill="url(#rev-grad)" />
      <polyline points={ptStr} fill="none" stroke="#D97706" strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}

export default function AdminAnalytics() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [revenuePoints, setRevenuePoints] = useState<RevenuePoint[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [funnel, setFunnel] = useState<OrderFunnel[]>([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getAnalyticsOverview(),
      getRevenueChart(days),
      getTopProducts(10),
      getOrderFunnel(),
    ])
      .then(([ov, rev, top, fn]) => {
        setOverview(ov);
        setRevenuePoints(rev);
        setTopProducts(top);
        setFunnel(fn);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [days]);

  const fmtINR = (n: number) => `₹${(n / 100000).toFixed(1)}L`;

  const funnelMax = funnel.length > 0 ? Math.max(...funnel.map((f) => f.count)) : 1;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-gray-900">Analytics</h1>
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
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="animate-pulse rounded-xl bg-gray-100 h-24" />
          ))}
        </div>
      ) : overview ? (
        <>
          {/* KPI cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              label="Total Revenue"
              value={fmtINR(overview.totalRevenue)}
              sub={`${fmtINR(overview.revenueThisMonth)} this month`}
              trend={{ pct: overview.revenueGrowthPct }}
            />
            <StatCard
              label="Orders"
              value={overview.totalOrders.toLocaleString("en-IN")}
              sub={`${overview.ordersThisMonth} this month`}
              trend={{ pct: overview.orderGrowthPct }}
            />
            <StatCard
              label="Avg Order Value"
              value={`₹${overview.averageOrderValue.toLocaleString("en-IN")}`}
            />
            <StatCard
              label="Customers"
              value={overview.totalCustomers.toLocaleString("en-IN")}
              sub={`+${overview.newCustomersThisMonth} new`}
            />
            <StatCard
              label="Pending Orders"
              value={overview.pendingOrders.toLocaleString("en-IN")}
            />
            <StatCard
              label="Active Schemes"
              value={overview.activeSchemes.toLocaleString("en-IN")}
            />
          </div>

          {/* Revenue chart */}
          <div className="bg-white rounded-xl border p-5 space-y-3">
            <h2 className="font-semibold text-gray-800">Revenue Trend</h2>
            {revenuePoints.length < 2 ? (
              <p className="text-sm text-gray-400">Not enough data to chart.</p>
            ) : (
              <>
                <MiniChart points={revenuePoints} />
                <div className="flex justify-between text-xs text-gray-400">
                  <span>{revenuePoints[0]?.date}</span>
                  <span>{revenuePoints[revenuePoints.length - 1]?.date}</span>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Top Products */}
            <div className="bg-white rounded-xl border p-5 space-y-3">
              <h2 className="font-semibold text-gray-800">Top Products</h2>
              {topProducts.length === 0 ? (
                <p className="text-sm text-gray-400">No data.</p>
              ) : (
                <div className="space-y-3">
                  {topProducts.slice(0, 8).map((p, idx) => (
                    <div key={p.productId} className="flex items-center gap-3">
                      <span className="text-xs font-bold text-gray-400 w-5">{idx + 1}</span>
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex-shrink-0 overflow-hidden">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">💍</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-800 truncate">{p.productName}</p>
                        <p className="text-xs text-gray-400">{p.totalSold} sold</p>
                      </div>
                      <p className="text-sm font-semibold text-gray-900 flex-shrink-0">
                        {fmtINR(p.totalRevenue)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Order Funnel */}
            <div className="bg-white rounded-xl border p-5 space-y-3">
              <h2 className="font-semibold text-gray-800">Order Funnel</h2>
              {funnel.length === 0 ? (
                <p className="text-sm text-gray-400">No data.</p>
              ) : (
                <div className="space-y-2">
                  {funnel.map((f) => {
                    const pct = (f.count / funnelMax) * 100;
                    return (
                      <div key={f.stage} className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 w-32 flex-shrink-0">{f.stage}</span>
                        <div className="flex-1 h-6 bg-gray-100 rounded-lg overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-lg flex items-center justify-end pr-2 transition-all"
                            style={{ width: `${pct}%` }}
                          >
                            {pct > 20 && (
                              <span className="text-xs font-medium text-white">{f.count}</span>
                            )}
                          </div>
                        </div>
                        {pct <= 20 && (
                          <span className="text-xs font-medium text-gray-700 w-8 text-right">{f.count}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-gray-400 py-16">
          <p className="text-4xl mb-3">📊</p>
          <p>Analytics data unavailable.</p>
        </div>
      )}
    </div>
  );
}
