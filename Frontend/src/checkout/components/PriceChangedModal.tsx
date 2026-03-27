interface Props {
  open: boolean;
  oldPrice: number;
  newPrice: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function PriceChangedModal({
  open,
  oldPrice,
  newPrice,
  onCancel,
  onConfirm,
}: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-xl">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Price Updated
        </h2>

        <p className="text-sm text-gray-600 mb-4">
          The price of your jewellery has changed due to a market rate update.
        </p>

        <div className="border rounded-lg p-4 mb-5">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-500">Previous price</span>
            <span className="line-through text-gray-500">
              ₹{oldPrice.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="flex justify-between text-base font-semibold">
            <span>Updated price</span>
            <span className="text-gray-900">
              ₹{newPrice.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 border rounded-lg py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Review Cart
          </button>

          <button
            onClick={onConfirm}
            className="flex-1 bg-gray-900 text-white rounded-lg py-2 text-sm font-medium hover:bg-black"
          >
            Proceed with Updated Price
          </button>
        </div>
      </div>
    </div>
  );
}
