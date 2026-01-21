import React, { useState } from "react";
import { useAuth } from "../../contexts/AuthContext";

const API_BASE = "http://localhost:5001"; // YARP later

export default function MarketRate() {
  const { token } = useAuth();
  const [price, setPrice] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  // TEMP: hardcode 24K Gold purity ID
  // Replace this with actual ID from DB
  const BASE_24K_PURITY_ID = "f73946fc-8267-46c9-a857-0cb00f8dc918";

  async function handleSubmit() {
    if (!price) {
      setMessage("Please enter price per gram");
      return;
    }

    if (!token) {
      setMessage("Admin not logged in");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const res = await fetch(`${API_BASE}/api/admin/market-rates/base`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          basePurityId: BASE_24K_PURITY_ID,
          pricePerGram: Number(price),
        }),
      });

      if (!res.ok) {
        const err = await res.text();
        throw new Error(err);
      }

      setMessage("✅ Market rate updated. Variant prices refreshed.");
      setPrice("");
    } catch (err: any) {
      setMessage(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-10 p-6 border rounded shadow">
      <h1 className="text-2xl font-bold mb-4">Update Gold Base Price (24K)</h1>

      <label className="block mb-2 font-medium">Price per gram</label>

      <input
        type="number"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
        className="w-full border px-3 py-2 rounded mb-4"
        placeholder="e.g. 7000"
      />

      <button
        onClick={handleSubmit}
        disabled={loading}
        className="w-full bg-yellow-600 text-white py-2 rounded hover:bg-yellow-700 disabled:opacity-50"
      >
        {loading ? "Updating..." : "Update Price"}
      </button>

      {message && <p className="mt-4 text-sm text-center">{message}</p>}
    </div>
  );
}
