import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

type Note = {
  id: string;
  message: string;
  createdAt: string;
  createdBy: string;
};

type Props = {
  orderId: string;
};

export default function AdminOrderNotes({ orderId }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [text, setText] = useState("");

  useEffect(() => {
    fetch(`/api/admin/orders/${orderId}/notes`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    })
      .then((r) => r.json())
      .then(setNotes);
  }, [orderId]);

  const addNote = async () => {
    if (!text.trim()) return;

    await fetch(`/api/admin/orders/${orderId}/notes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ message: text }),
    });

    setText("");
    window.location.reload();
  };

  return (
    <div className="border rounded p-4 space-y-3">
      <h3 className="font-semibold">Admin Notes</h3>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full rounded border p-2 text-sm"
        placeholder="Add internal note…"
      />

      <button
        onClick={addNote}
        className="rounded bg-gray-900 px-3 py-2 text-sm text-white"
      >
        Save Note
      </button>

      <div className="space-y-2 text-sm">
        {notes.map((n) => (
          <div key={n.id} className="rounded bg-gray-50 p-2">
            <p>{n.message}</p>
            <p className="text-xs text-gray-500">
              {n.createdBy} · {new Date(n.createdAt).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
