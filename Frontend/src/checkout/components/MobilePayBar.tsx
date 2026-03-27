type Props = {
  total: number;
  loading: boolean;
  onPay: () => void;
};

const MobilePayBar = ({ total, loading, onPay }: Props) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-white px-4 py-3 shadow-[0_-2px_8px_rgba(0,0,0,0.06)] md:hidden">
      <div className="flex items-center justify-between">
        {/* Amount */}
        <div>
          <p className="text-xs text-gray-500">Payable Amount</p>
          <p className="text-base font-semibold text-gray-900">
            ₹{total.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-gray-500">Inclusive of all taxes</p>
        </div>

        {/* Pay CTA */}
        <button
          disabled={loading}
          onClick={onPay}
          className="
            rounded-md
            bg-gray-900
            px-6 py-3
            text-sm font-medium
            text-white
            hover:bg-black
            disabled:opacity-50
          "
        >
          {loading ? "Processing..." : "Pay Now"}
        </button>
      </div>
    </div>
  );
};

export default MobilePayBar;
