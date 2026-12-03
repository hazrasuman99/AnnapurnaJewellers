import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import GoldConfirmModal from "./GoldConfirmModal";

const API_BASE = "http://localhost:5001";

export default function GoldRateSection() {
  const { token } = useAuth();

  const [purityId, setPurityId] = useState("");
  const [purityName, setPurityName] = useState("");

  const [currentRate, setCurrentRate] = useState<number | null>(null);
  const [newRate, setNewRate] = useState("");

  const [purities, setPurities] = useState<any[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [message, setMessage] = useState("");

  /* -------- Load Gold Purities -------- */
  useEffect(() => {
    fetch(`${API_BASE}/api/master/metals`)
      .then((r) => r.json())
      .then((metals) => {
        const gold = metals.find((m: any) => m.name.toLowerCase() === "gold");
        if (!gold) return;

        fetch(`${API_BASE}/api/master/metals/${gold.id}/purities`)
          .then((r) => r.json())
          .then(setPurities);
      });
  }, []);

  /* -------- Fetch existing rate -------- */
  useEffect(() => {
    if (!purityId || !token) {
      setCurrentRate(null);
      return;
    }

    fetch(`${API_BASE}/api/admin/market-rates/${purityId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => setCurrentRate(d.pricePerGram))
      .catch(() => setCurrentRate(null));
  }, [purityId, token]);

  async function confirmSave() {
    if (!token) return;

    await fetch(`${API_BASE}/api/admin/market-rates`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        metalPurityId: purityId,
        pricePerGram: Number(newRate),
      }),
    });

    setCurrentRate(Number(newRate));
    setNewRate("");
    setConfirmOpen(false);
    setMessage("✅ Gold prices updated and refreshed");
  }

  return (
    <div className="border rounded-lg p-5 bg-white mt-6">
      <h3 className="text-lg font-semibold mb-4">🟡 Gold Pricing</h3>

      <label className="block text-sm font-medium mb-1">
        Base Purity (24K)
      </label>
      <select
        className="border p-2 w-full rounded mb-3"
        value={purityId}
        onChange={(e) => {
          const p = purities.find((x) => x.id === e.target.value);
          setPurityId(e.target.value);
          setPurityName(p?.name || "");
        }}
      >
        <option value="">Select purity</option>
        {purities.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <p className="text-sm mb-2">
        <strong>Current Rate:</strong>{" "}
        {currentRate != null
          ? `₹${currentRate.toLocaleString("en-IN")} / gram`
          : "Not set"}
      </p>

      <label className="block text-sm font-medium mb-1">
        New Base Price (₹ / gram)
      </label>
      <input
        type="number"
        className="border p-2 w-full rounded mb-4"
        value={newRate}
        onChange={(e) => setNewRate(e.target.value)}
      />

      <button
        disabled={!newRate}
        onClick={() => setConfirmOpen(true)}
        className="bg-yellow-600 text-white w-full py-2 rounded"
      >
        Update Gold Price
      </button>

      {message && (
        <p className="text-sm text-center mt-3 text-gray-700">{message}</p>
      )}

      <GoldConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmSave}
        purityName={purityName}
        oldRate={currentRate}
        newRate={Number(newRate)}
      />
    </div>
  );
}
