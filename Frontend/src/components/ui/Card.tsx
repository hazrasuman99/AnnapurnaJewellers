import type { HTMLAttributes } from "react";
import { cx } from "../../lib/cx";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean;
  interactive?: boolean;
}

/** Surface for grouped content. `interactive` adds press feedback for tappable cards. */
export default function Card({ padded = true, interactive, className, ...rest }: CardProps) {
  return (
    <div
      className={cx(
        "card bg-surface rounded-card border border-line shadow-subtle",
        padded && "p-4",
        interactive && "transition active:scale-[0.99] hover:shadow-card cursor-pointer",
        className,
      )}
      {...rest}
    />
  );
}
