import { useEffect, useState } from "react";

export function useAnimatedNumber(value: number) {
  const [displayValue, setDisplayValue] = useState(value);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (value === displayValue) return;

    setAnimating(true);

    const timeout = setTimeout(() => {
      setDisplayValue(value);
      setAnimating(false);
    }, 180); // timing sweet spot

    return () => clearTimeout(timeout);
  }, [value, displayValue]);

  return { displayValue, animating };
}
