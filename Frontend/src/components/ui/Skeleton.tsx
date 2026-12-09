import { cx } from "../../lib/cx";

/** Loading placeholder. Size it with className (e.g. "h-4 w-32", "aspect-[4/5] w-full"). */
export default function Skeleton({ className, rounded = "card" }: { className?: string; rounded?: "card" | "control" | "full" }) {
  const r = rounded === "full" ? "rounded-full" : rounded === "control" ? "rounded-control" : "rounded-card";
  return <div aria-hidden="true" className={cx("animate-pulse bg-page-alt", r, className)} />;
}
