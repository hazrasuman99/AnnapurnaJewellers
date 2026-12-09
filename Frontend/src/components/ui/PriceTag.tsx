import { formatINR } from "../../lib/format";
import { cx } from "../../lib/cx";

export interface PriceTagProps {
  amount: number;
  /** Original price, shown struck through. */
  compareAt?: number;
  /** Show the "incl. GST" note (all customer prices include GST). */
  inclGst?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizes = { sm: "text-sm", md: "text-lg", lg: "text-2xl" } as const;

/** Every price in the app goes through this, so formatting and the GST note stay consistent. */
export default function PriceTag({ amount, compareAt, inclGst, size = "md", className }: PriceTagProps) {
  return (
    <span className={cx("inline-flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cx("font-semibold text-ink", sizes[size])}>{formatINR(amount)}</span>
      {compareAt != null && compareAt > amount && (
        <span className="text-sm text-ink-muted line-through">{formatINR(compareAt)}</span>
      )}
      {inclGst && <span className="text-xs text-ink-muted">incl. GST</span>}
    </span>
  );
}
