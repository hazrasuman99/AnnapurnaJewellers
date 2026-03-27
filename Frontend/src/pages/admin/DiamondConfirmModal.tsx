import React from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;

  cut: string;
  color: string;
  clarity: string;

  oldRate?: number | null;
  newRate: number;
}

export default function DiamondConfirmModal({
  open,
  onClose,
  onConfirm,
  cut,
  color,
  clarity,
  oldRate,
  newRate,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white w-full max-w-md rounded-lg shadow-xl p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Confirm Diamond Rate Update
        </h3>

        <div className="text-sm text-gray-700 space-y-2">
          <p>
            <strong>Cut:</strong> {cut}
          </p>
          <p>
            <strong>Color:</strong> {color}
          </p>
          <p>
            <strong>Clarity:</strong> {clarity}
          </p>

          <hr />

          <p>
            <strong>Current Rate:</strong>{" "}
            {oldRate != null
              ? `₹${oldRate.toLocaleString("en-IN")}`
              : "Not set"}
          </p>

          <p>
            <strong>New Rate:</strong> ₹{newRate.toLocaleString("en-IN")}
          </p>

          <p className="text-xs text-gray-500 mt-2">
            ⚠️ This will update all jewellery using this diamond combination and
            recalculate prices immediately.
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded border text-sm"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            className="px-4 py-2 rounded bg-indigo-600 text-white text-sm hover:bg-indigo-700"
          >
            Proceed & Update
          </button>
        </div>
      </div>
    </div>
  );
}
