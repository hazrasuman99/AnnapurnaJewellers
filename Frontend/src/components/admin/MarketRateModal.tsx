import React, { useEffect, useState } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Metal {
  id: string;
  name: string; // Gold / Silver / Diamond
}

interface Purity {
  id: string;
  name: string;
}

const API_BASE = "http://localhost:5001";

export default function MarketRateModal({ open, onClose }: Props) {
  const [metals, setMetals] = useState<Metal[]>([]);
  const [purities, setPurities] = useState<Purity[]>([]);

  const [metalId, setMetalId] = useState("");
  const [metalName, setMetalName] = useState(""); // 👈 derived from DB

  const [goldPrice, setGoldPrice] = useState("");
  const [manualRates, setManualRates] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const normalizedMetal = metalName?.toLowerCase() || "";

  /* ---------- Load metals ---------- */
  useEffect(() => {
    if (!open) return;

    fetch(`${API_BASE}/api/master/metals`)
      .then((r) => r.json())
      .then(setMetals);
  }, [open]);

  /* ---------- Load purities ---------- */
  useEffect(() => {
    if (!metalId) {
      setPurities([]);
      return;
    }

    fetch(`${API_BASE}/api/master/metals/${metalId}/purities`)
      .then((r) => r.json())
      .then(setPurities);
  }, [metalId]);

  if (!open) return null;

  function updateManualRate(purityId: string, value: string) {
    setManualRates((prev) => ({ ...prev, [purityId]: value }));
  }

  /* ---------- Submit ---------- */
  async function handleSubmit() {
    if (!metalId) {
      setMessage("Select a metal first");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      setMessage("Admin not logged in");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const metal = metalName.toLowerCase();

      // 🔸 GOLD → only base purity
      if (metal === "gold") {
        if (!goldPrice) {
          setMessage("Enter gold base price");
          return;
        }

        const basePurity = purities.find((p) =>
          p.name.toLowerCase().includes("24"),
        );

        if (!basePurity) {
          setMessage("24K purity not found");
          return;
        }

        await fetch(`${API_BASE}/api/admin/market-rates`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            metalPurityId: basePurity.id,
            pricePerGram: Number(goldPrice),
          }),
        });
      }

      // 🔸 SILVER / DIAMOND → manual per purity
      if (metal === "silver" || metal === "diamond") {
        for (const purity of purities) {
          const price = manualRates[purity.id];
          if (!price) continue;

          await fetch(`${API_BASE}/api/admin/market-rates`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              metalPurityId: purity.id,
              pricePerGram: Number(price),
            }),
          });
        }
      }

      setMessage("✅ Market rates updated");
      setTimeout(onClose, 800);
    } catch (e: any) {
      setMessage(e.message || "Failed to update rates");
    } finally {
      setLoading(false);
    }
  }

  /* ---------- UI helpers ---------- */

  function renderGold() {
    return (
      <>
        <label className="block font-medium mb-1">
          Gold Base Price (24K) – ₹ / gram
        </label>
        <input
          type="number"
          step="0.01"
          className="border p-2 w-full rounded"
          value={goldPrice}
          onChange={(e) => setGoldPrice(e.target.value)}
        />
        <p className="text-sm text-gray-600 mt-2">
          ℹ️ 22K and 18K prices auto-calculate
        </p>
      </>
    );
  }

  function renderManualRates(title: string, unit: string) {
    if (purities.length === 0) {
      return (
        <p className="text-sm text-gray-500">No pricing categories found</p>
      );
    }

    return (
      <>
        <h3 className="font-semibold mb-2">{title}</h3>

        {purities.map((p) => (
          <div key={p.id} className="flex items-center gap-3 mb-3">
            <span className="w-44 font-medium">{p.name}</span>

            <input
              type="number"
              step="0.01"
              className="border p-2 flex-1 rounded"
              placeholder={`₹ / ${unit}`}
              value={manualRates[p.id] || ""}
              onChange={(e) => updateManualRate(p.id, e.target.value)}
            />
          </div>
        ))}
      </>
    );
  }

  /* ---------- Render ---------- */

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white w-full max-w-lg rounded-lg shadow-xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-3 right-4 text-gray-500 text-xl"
        >
          ×
        </button>

        <h2 className="text-2xl font-bold text-yellow-700 mb-4">
          Update Market Rates
        </h2>

        {/* Metal selector */}
        <select
          className="border p-2 w-full rounded mb-4"
          value={metalId}
          onChange={(e) => {
            const m = metals.find((x) => x.id === e.target.value);
            setMetalId(e.target.value);
            setMetalName(m?.name || "");
            setGoldPrice("");
            setManualRates({});
          }}
        >
          <option value="">Select metal</option>
          {metals.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {normalizedMetal === "gold" && renderGold()}
        {normalizedMetal === "silver" &&
          renderManualRates("Silver Prices (₹ / gram)", "gram")}
        {normalizedMetal === "diamond" &&
          renderManualRates("Diamond Prices (₹ / carat)", "carat")}

        <button
          onClick={handleSubmit}
          disabled={loading}
          className="bg-yellow-600 text-white w-full py-2 rounded mt-6"
        >
          {loading ? "Saving..." : "Save Rates"}
        </button>

        {message && <p className="text-center text-sm mt-3">{message}</p>}
      </div>
    </div>
  );
}
