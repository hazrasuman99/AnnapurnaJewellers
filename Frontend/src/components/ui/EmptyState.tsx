import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  message?: string;
  action?: ReactNode;
  className?: string;
}

/** Shown when a list has nothing (empty cart, no orders, no results). */
export default function EmptyState({ icon, title, message, action, className }: EmptyStateProps) {
  return (
    <div className={cx("flex flex-col items-center text-center gap-3 px-6 py-12", className)}>
      {icon && <div className="text-4xl" aria-hidden="true">{icon}</div>}
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      {message && <p className="text-sm text-ink-muted max-w-xs">{message}</p>}
      {action}
    </div>
  );
}
