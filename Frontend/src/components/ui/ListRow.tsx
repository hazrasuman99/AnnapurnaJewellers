import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cx } from "../../lib/cx";

export interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Makes the row a link (shows a chevron). */
  to?: string;
  onClick?: () => void;
  className?: string;
}

/** Settings/menu-style row: account menu, order list items, admin card lists. */
export default function ListRow({ title, subtitle, leading, trailing, to, onClick, className }: ListRowProps) {
  const body = (
    <>
      {leading && <span className="shrink-0 text-xl" aria-hidden="true">{leading}</span>}
      <span className="flex-1 min-w-0">
        <span className="block text-base text-ink truncate">{title}</span>
        {subtitle && <span className="block text-sm text-ink-muted truncate">{subtitle}</span>}
      </span>
      {trailing}
      {(to || onClick) && <span className="text-ink-muted" aria-hidden="true">›</span>}
    </>
  );
  const cls = cx("no-underline flex items-center gap-3 min-h-[56px] px-4 py-2 text-left w-full", (to || onClick) && "active:bg-page-alt hover:bg-page-alt", className);
  if (to) return <Link to={to} className={cls}>{body}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{body}</button>;
  return <div className={cls}>{body}</div>;
}
