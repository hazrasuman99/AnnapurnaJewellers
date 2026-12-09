/**
 * The one set of display formatters. Indian conventions throughout:
 * ₹ with Indian digit grouping (1,38,357.14), grams, and IST dates.
 */
const inr2 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("en-IN");

/** ₹1,38,357.14 — pass `{ whole: true }` for ₹1,38,357 (listing cards, totals in chips). */
export function formatINR(value: number | null | undefined, opts: { whole?: boolean } = {}): string {
  if (value == null || Number.isNaN(value)) return "—";
  return (opts.whole ? inr0 : inr2).format(value);
}

/** 1,38,357 — plain number with Indian grouping. */
export function formatNumber(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return num.format(value);
}

/** 8.5 g */
export function formatGrams(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${Number(value.toFixed(3))} g`;
}

const IST = "Asia/Kolkata";
const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: IST });
const dateTimeFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: IST });

/** 9 Dec 2026 (IST) */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? "—" : dateFmt.format(d);
}

/** 9 Dec 2026, 5:20 pm (IST) */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? "—" : dateTimeFmt.format(d);
}
