import type { ButtonHTMLAttributes } from "react";
import { cx } from "../../lib/cx";

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Filter / choice chip (occasion, style, variant). Toggle with `selected`. */
export default function Chip({ selected, className, type = "button", children, ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cx(
        "inline-flex items-center gap-1 min-h-[36px] px-4 rounded-full border text-sm whitespace-nowrap transition",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        selected ? "bg-accent text-on-accent border-accent" : "bg-surface text-ink border-line hover:border-accent",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
