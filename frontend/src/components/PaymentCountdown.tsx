import { useCountdown } from "../hooks/useCountdown";

type Props = {
  expiresAt: string | null;
};

export default function PaymentCountdown({ expiresAt }: Props) {
  const { minutes, seconds, isExpired } = useCountdown(expiresAt);

  if (!expiresAt) return null;

  if (isExpired) {
    return (
      <div className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
        Payment window expired. Please request a new payment link.
      </div>
    );
  }

  return (
    <div className="rounded-md bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
      ⏳ Please complete payment within{" "}
      <b>
        {minutes}:{seconds.toString().padStart(2, "0")}
      </b>{" "}
      to avoid order cancellation
    </div>
  );
}
