import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import SilverConfirmModal from "./SilverConfirmModal";

const API_BASE = "http://localhost:5001";

export default function SilverRateSection() {
  const { token } = useAuth();

  const [purities, setPurities] = useState<any[]>([]);
  const [purityId, setPurityId] = useState("");
  const [purityName, setPurityName] = useState("");

  const [currentRate, setCurrentRate] = useState<number | null>(null);
  const [newRate, setNewRate] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/master/metals`)
      .then((r) => r.json())
      .then((metals) => {
        const silver = metals.find(
          (m: any) => m.name.toLowerCase() === "silver",
        );
        if (!silver) return;

        fetch(`${API_BASE}/api/master/metals/${silver.id}/purities`)
          .then((r) => r.json())
          .then(setPurities);
      });
  }, []);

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
  }

  return (
    <div className="border rounded-lg p-5 bg-white mt-6">
      <h3 className="text-lg font-semibold mb-4">⚪ Silver Pricing</h3>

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
        {currentRate != null ? `₹${currentRate} / gram` : "Not set"}
      </p>

      <input
        type="number"
        className="border p-2 w-full rounded mb-4"
        placeholder="New price / gram"
        value={newRate}
        onChange={(e) => setNewRate(e.target.value)}
      />

      <button
        disabled={!newRate}
        onClick={() => setConfirmOpen(true)}
        className="bg-gray-800 text-white w-full py-2 rounded"
      >
        Update Silver Price
      </button>

      <SilverConfirmModal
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
