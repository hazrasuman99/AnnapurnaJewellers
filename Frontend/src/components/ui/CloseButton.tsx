import type { MouseEvent } from "react";

interface CloseButtonProps {
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  /** Accessible name, e.g. "Close search". Defaults to "Close". */
  label?: string;
  /**
   * "corner" (default): pinned to the top-right of a `relative` parent, as in popups.
   * "inline": sits in normal layout flow, e.g. inside a header row.
   */
  placement?: "corner" | "inline";
  /** "md" (36px, default) for popups; "sm" (28px) for small inline panels. */
  size?: "sm" | "md";
  className?: string;
}

/**
 * The one close (×) button used across the app: round, white, soft shadow,
 * red on hover and keyboard focus.
 */
export default function CloseButton({
  onClick,
  label = "Close",
  placement = "corner",
  size = "md",
  className = "",
}: CloseButtonProps) {
  const sizeClass = size === "sm" ? "w-7 h-7 text-base" : "w-9 h-9 text-xl";
  const placeClass = placement === "corner" ? "absolute top-3 right-3 z-20" : "shrink-0";

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`${placeClass} ${sizeClass} flex items-center justify-center rounded-full bg-surface/90 backdrop-blur text-ink font-semibold leading-none shadow-card transition hover:bg-danger/10 hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-danger ${className}`}
    >
      <span aria-hidden="true">×</span>
    </button>
  );
}
