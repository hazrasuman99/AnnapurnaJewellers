import React from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;

  purityName: string;
  oldRate?: number | null;
  newRate: number;
}

export default function GoldConfirmModal({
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
      <div className="bg-white w-full max-w-md rounded-lg shadow-xl p-6">
        <h3 className="text-lg font-semibold mb-4">
          Confirm Gold Price Update
        </h3>

        <div className="text-sm space-y-2 text-gray-700">
          <p>
            <strong>Base Purity:</strong> {purityName}
          </p>

          <hr />

          <p>
            <strong>Current Rate:</strong>{" "}
            {oldRate != null
              ? `₹${oldRate.toLocaleString("en-IN")} / gram`
              : "Not set"}
          </p>

          <p>
            <strong>New Rate:</strong> ₹{newRate.toLocaleString("en-IN")} / gram
          </p>

          <p className="text-xs text-gray-500 mt-2">
            ⚠️ This will automatically recalculate all gold purities (22K, 18K)
            and refresh every gold jewellery price.
          </p>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="border px-4 py-2 rounded text-sm"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            className="bg-yellow-600 text-white px-4 py-2 rounded text-sm hover:bg-yellow-700"
          >
            Proceed & Update
          </button>
        </div>
      </div>
    </div>
  );
}
