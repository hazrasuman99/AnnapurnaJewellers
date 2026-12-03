import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

type ExperienceMode = "default" | "festive" | "winter" | "occasion";
const API_BASE = "http://localhost:5002";

export default function AdminDashboard() {
  const [liveMode, setLiveMode] = useState<ExperienceMode>("default");
  const [error, setError] = useState<string | null>(null);

  /* --------------------------------
     Load LIVE mode (read-only)
     -------------------------------- */
  useEffect(() => {
    fetch(`${API_BASE}/api/site/experience`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load experience");
        return res.json();
      })
      .then((data) => {
        if (data?.mode) {
          setLiveMode(data.mode);
        }
      })
      .catch(() => {
        setError("⚠️ Failed to load site experience");
      });
  }, []);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>

      {/* --------------------------------
         Site Experience (READ ONLY)
         -------------------------------- */}
      <div className="bg-white rounded-xl border p-6 space-y-3">
        <h2 className="text-lg font-semibold text-gray-800">Site Experience</h2>

        <p className="text-sm text-gray-600">
          Current live experience mode applied for all visitors.
        </p>

        <div className="flex items-center gap-3 text-sm">
          <span className="text-gray-500">Live mode:</span>
          <span className="font-semibold text-[color:var(--accent)] capitalize">
            {liveMode}
          </span>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="pt-3">
          <Link
            to="/admin/settings"
            className="
              inline-block
              text-sm
              text-[color:var(--accent)]
              hover:underline
            "
          >
            Change experience settings →
          </Link>
        </div>
      </div>

      {/* --------------------------------
         Other Admin Areas (OVERVIEW)
         -------------------------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Orders */}
        <Link
          to="/admin/orders"
          className="bg-white rounded-xl border p-5 hover:shadow-md transition"
        >
          <h3 className="font-semibold text-gray-800 mb-1">Orders</h3>
          <p className="text-sm text-gray-600">
            View and track all customer orders.
          </p>
        </Link>

        {/* Market Rates */}
        <div className="bg-white rounded-xl border p-5">
          <h3 className="font-semibold text-gray-800 mb-1">Market Rates</h3>
          <p className="text-sm text-gray-600">
            Gold, silver and diamond pricing.
          </p>
        </div>

        {/* Products */}
        <div className="bg-white rounded-xl border p-5">
          <h3 className="font-semibold text-gray-800 mb-1">Products</h3>
          <p className="text-sm text-gray-600">
            Add and manage jewellery listings.
          </p>
        </div>

        {/* Payments */}
        <Link
          to="/admin/payments"
          className="bg-white rounded-xl border p-5 hover:shadow-md transition"
        >
          <h3 className="font-semibold text-gray-800 mb-1">Payments</h3>
          <p className="text-sm text-gray-600">
            View all payment transactions.
          </p>
        </Link>
      </div>
    </div>
  );
}
