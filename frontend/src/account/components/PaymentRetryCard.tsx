import { useEffect, useState } from "react";
import api from "../../utils/axios";

type Props = {
  orderId: string;
  createdAt: string;
  amount: number;
};

export default function PaymentRetryCard({
  orderId,
  createdAt,
  amount,
}: Props) {
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    const expiry = new Date(createdAt).getTime() + 5 * 60 * 1000;

    const timer = setInterval(() => {
      const diff = expiry - Date.now();
      setRemainingMs(diff > 0 ? diff : 0);
    }, 1000);

    return () => clearInterval(timer);
  }, [createdAt]);

  const expired = remainingMs <= 0;

  const minutes = Math.floor(remainingMs / 60000);
  const seconds = Math.floor((remainingMs % 60000) / 1000);

  const handleRetry = async () => {
    const res = await api.post("/payments/retry", {
      orderId,
      amount,
    });

    if (res.data?.redirectUrl) {
      window.location.href = res.data.redirectUrl;
    }
  };

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-5 space-y-3">
      <p className="text-sm font-medium text-amber-800">Payment incomplete</p>

      {!expired ? (
        <>
          <p className="text-sm text-amber-700">
            Complete payment within{" "}
            <strong>
              {minutes}:{seconds.toString().padStart(2, "0")}
            </strong>{" "}
            to confirm your order.
          </p>

          <button
            onClick={handleRetry}
            className="rounded-md bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700"
          >
            Retry Payment
          </button>
        </>
      ) : (
        <p className="text-sm text-amber-700">
          Payment window expired. Please place the order again.
        </p>
      )}
    </div>
  );
}
