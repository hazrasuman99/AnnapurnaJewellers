import { useEffect, useState } from "react";

interface Metal {
  id: string;
  name: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

const API_BASE = "http://localhost:5001";
const token = localStorage.getItem("token");

export default function AddMetalPurityModal({ open, onClose }: Props) {
  const [metals, setMetals] = useState<Metal[]>([]);
  const [metalId, setMetalId] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [factor, setFactor] = useState<string>("");
  const [error, setError] = useState<string>("");

  useEffect(() => {
    if (!open) return;

    fetch(`${API_BASE}/api/master/metals`)
      .then((r) => r.json())
      .then((data: Metal[]) => setMetals(data))
      .catch(() => setError("Failed to load metals"));
  }, [open]);

  if (!open) return null;

  const submit = async () => {
    if (!metalId || !name.trim() || !factor) {
      setError("All fields are required");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/admin/metals/${metalId}/purities`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name,
            purityFactor: parseFloat(factor),
          }),
        },
      );

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg);
      }

      setMetalId("");
      setName("");
      setFactor("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add purity");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded w-96">
        <h2 className="text-xl font-semibold mb-4">Add Metal Purity</h2>

        <select
          value={metalId}
          onChange={(e) => setMetalId(e.target.value)}
          className="w-full border p-2 rounded mb-2"
        >
          <option value="">Select Metal</option>
          {metals.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="22K, 18K"
          className="w-full border p-2 rounded mb-2"
        />

        <input
          type="number"
          step="0.001"
          value={factor}
          onChange={(e) => setFactor(e.target.value)}
          placeholder="Purity Factor (0.916)"
          className="w-full border p-2 rounded mb-2"
        />

        {error && <p className="text-red-600 text-sm mb-2">{error}</p>}

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="border px-4 py-2 rounded">
            Cancel
          </button>
          <button
            onClick={submit}
            className="bg-yellow-600 text-white px-4 py-2 rounded"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
