type Props = {
  price: number;
  onVisitStore: () => void;
};

export default function EmiStoreStrip({ price, onVisitStore }: Props) {
  const emiEstimate = Math.ceil(price / 12);

  return (
    <div
      className="
        flex flex-col gap-3
        border rounded-xl
        px-4 py-3
        bg-[color:var(--bg-secondary)]
        text-sm
      "
    >
      {/* EMI */}
      <div className="flex items-center justify-between">
        <span className="text-gray-600">EMI starting from</span>
        <span className="font-medium text-gray-900">
          ₹{emiEstimate.toLocaleString("en-IN")}/month
        </span>
      </div>

      {/* Divider */}
      <div className="h-px bg-[color:var(--border-soft)]" />

      {/* Store pickup */}
      <div className="flex items-center justify-between">
        <span className="text-gray-600">Try & collect from store</span>
        <button
          onClick={onVisitStore}
          className="
            text-[color:var(--accent)]
            font-medium
            hover:underline
          "
        >
          Find store
        </button>
      </div>
    </div>
  );
}
