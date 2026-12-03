import { useEffect, useState } from "react";

export function useCountdown(expiresAt: string | null) {
  const calculateRemaining = () => {
    if (!expiresAt) return 0;
    return Math.max(
      0,
      new Date(expiresAt).getTime() - Date.now(),
    );
  };

  const [remainingMs, setRemainingMs] = useState(calculateRemaining);

  useEffect(() => {
    if (!expiresAt) return;

    const interval = setInterval(() => {
      setRemainingMs(calculateRemaining());
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  const totalSeconds = Math.floor(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return {
    remainingMs,
    minutes,
    seconds,
    isExpired: remainingMs <= 0,
  };
}
