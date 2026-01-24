import { useState } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
}

const API_BASE = "http://localhost:5001";
const token = localStorage.getItem("token");

export default function AddMetalModal({ open, onClose }: Props) {
  const [name, setName] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  if (!open) return null;

  const submit = async () => {
    if (!name.trim()) {
      setError("Metal name is required");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE}/api/admin/metals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name }),
      });

      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg);
      }

      setName("");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add metal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
      <div className="bg-white p-6 rounded w-96">
        <h2 className="text-xl font-semibold mb-4">Add Metal</h2>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Gold, Silver, Diamond"
          className="w-full border p-2 rounded mb-2"
        />

        {error && <p className="text-red-600 text-sm mb-2">{error}</p>}

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 border rounded">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={loading}
            className="px-4 py-2 bg-yellow-600 text-white rounded"
          >
            {loading ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
