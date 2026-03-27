import React, { useEffect, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import DiamondConfirmModal from "./DiamondConfirmModal";

const API_BASE = "http://localhost:5001";

const CUTS = ["Excellent", "Very Good", "Good"];
const COLORS = ["D", "E", "F", "G", "H"];
const CLARITIES = ["IF", "VVS1", "VVS2", "VS1", "VS2"];

export default function DiamondRateSection() {
  const { token } = useAuth();

  const [cut, setCut] = useState("");
  const [color, setColor] = useState("");
  const [clarity, setClarity] = useState("");

  const [currentRate, setCurrentRate] = useState<number | null>(null);
  const [newRate, setNewRate] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const [confirmOpen, setConfirmOpen] = useState(false);

  /* ---------------- Fetch existing rate ---------------- */
  useEffect(() => {
    if (!cut || !color || !clarity || !token) {
      setCurrentRate(null);
      return;
    }

    fetch(
      `${API_BASE}/api/admin/diamond-rates/lookup?cut=${cut}&color=${color}&clarity=${clarity}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    )
      .then((r) => r.json())
      .then((data) => {
        if (data && data.ratePerCarat) {
          setCurrentRate(data.ratePerCarat);
        } else {
          setCurrentRate(null);
        }
      })
      .catch(() => setCurrentRate(null));
  }, [cut, color, clarity, token]);

  /* ---------------- Confirm save ---------------- */
  async function confirmSave() {
    if (!token) return;

    try {
      setLoading(true);
      setMessage("");

      await fetch(`${API_BASE}/api/admin/diamond-rates`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          cut,
          color,
          clarity,
          ratePerCarat: Number(newRate),
        }),
      });

      setMessage("✅ Diamond rate updated successfully");
      setConfirmOpen(false);
      setCurrentRate(Number(newRate));
      setNewRate("");
    } catch {
      setMessage("Failed to update diamond rate");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border rounded-lg p-5 bg-white mt-6">
      <h3 className="text-lg font-semibold mb-4">💎 Diamond Pricing</h3>

      {/* Cut */}
      <label className="block text-sm font-medium mb-1">Cut</label>
      <select
        className="border p-2 w-full rounded mb-3"
        value={cut}
        onChange={(e) => setCut(e.target.value)}
      >
        <option value="">Select Cut</option>
        {CUTS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>

      {/* Color */}
      <label className="block text-sm font-medium mb-1">Color</label>
      <select
        className="border p-2 w-full rounded mb-3"
        value={color}
        onChange={(e) => setColor(e.target.value)}
      >
        <option value="">Select Color</option>
        {COLORS.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>

      {/* Clarity */}
      <label className="block text-sm font-medium mb-1">Clarity</label>
      <select
        className="border p-2 w-full rounded mb-3"
        value={clarity}
        onChange={(e) => setClarity(e.target.value)}
      >
        <option value="">Select Clarity</option>
        {CLARITIES.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>

      {/* Current Rate */}
      <p className="text-sm text-gray-700 mb-2">
        <strong>Current Rate:</strong>{" "}
        {currentRate != null
          ? `₹${currentRate.toLocaleString("en-IN")} / carat`
          : "Not set"}
      </p>

      {/* New Rate */}
      <label className="block text-sm font-medium mb-1">
        New Rate (₹ per carat)
      </label>
      <input
        type="number"
        className="border p-2 w-full rounded mb-4"
        value={newRate}
        onChange={(e) => setNewRate(e.target.value)}
      />

      <button
        disabled={!newRate || loading}
        onClick={() => setConfirmOpen(true)}
        className="bg-indigo-600 text-white w-full py-2 rounded hover:bg-indigo-700 disabled:opacity-50"
      >
        Update Diamond Rate
      </button>

      {message && (
        <p className="text-sm text-center mt-3 text-gray-700">{message}</p>
      )}

      <DiamondConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={confirmSave}
        cut={cut}
        color={color}
        clarity={clarity}
        oldRate={currentRate}
        newRate={Number(newRate)}
      />
    </div>
  );
}
