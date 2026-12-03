import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

type Props = {
  orderId: string;
  amount: number;
  paymentExpiresAt: string; // ISO string from backend
};

export default function PaymentRetryCard({ orderId, amount, paymentExpiresAt }: Props) {
  const navigate = useNavigate();
  const [remainingMs, setRemainingMs] = useState(() =>
    Math.max(0, new Date(paymentExpiresAt).getTime() - Date.now())
  );

  useEffect(() => {
    if (remainingMs <= 0) return;
    const timer = setInterval(() => {
      const diff = new Date(paymentExpiresAt).getTime() - Date.now();
      setRemainingMs(diff > 0 ? diff : 0);
    }, 1000);
    return () => clearInterval(timer);
  }, [paymentExpiresAt]);

  const expired = remainingMs <= 0;
  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);

  const handleRetry = () => {
    // Navigate to checkout with this order pre-loaded for retry
    navigate(`/checkout?retryOrderId=${orderId}&amount=${amount}`);
  };

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-amber-600">⏳</span>
        <p className="text-sm font-semibold text-amber-900">Payment incomplete</p>
      </div>

      {!expired ? (
        <>
          <p className="text-sm text-amber-800">
            Complete payment within{" "}
            <span className="font-bold tabular-nums">
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>{" "}
            to confirm your order. After this, you'll need to place a new order.
          </p>

          <button
            onClick={handleRetry}
            className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 transition-colors"
          >
            Complete Payment · ₹{amount.toLocaleString("en-IN")}
          </button>
        </>
      ) : (
        <div>
          <p className="text-sm text-amber-800 mb-3">
            Payment window has expired. Please place a new order.
          </p>
          <button
            onClick={() => navigate("/products")}
            className="rounded-lg border border-amber-400 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100 transition-colors"
          >
            Browse Products
          </button>
        </div>
      )}
    </div>
  );
}
