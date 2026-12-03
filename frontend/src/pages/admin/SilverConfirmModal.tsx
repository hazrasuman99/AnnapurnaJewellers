import React from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;

  purityName: string;
  oldRate?: number | null;
  newRate: number;
}

export default function SilverConfirmModal({
  open,
  onClose,
  onConfirm,
  purityName,
  oldRate,
  newRate,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white w-full max-w-md rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">
          Confirm Silver Price Update
        </h3>

        <p>
          <strong>Purity:</strong> {purityName}
        </p>

        <p className="mt-2">
          <strong>Current Rate:</strong>{" "}
          {oldRate != null ? `₹${oldRate} / gram` : "Not set"}
        </p>

        <p>
          <strong>New Rate:</strong> ₹{newRate} / gram
        </p>

        <div className="mt-6 flex justify-end gap-3">
          <button onClick={onClose} className="border px-4 py-2 rounded">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="bg-gray-800 text-white px-4 py-2 rounded"
          >
            Confirm Update
          </button>
        </div>
      </div>
    </div>
  );
}
