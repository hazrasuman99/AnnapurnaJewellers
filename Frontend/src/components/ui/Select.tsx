import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { cx } from "../../lib/cx";

export interface SelectOption { value: string; label: string; }

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  options: readonly SelectOption[];
  error?: string;
}

/** Native select (best on phones: opens the OS picker). */
const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, error, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className={cx("flex flex-col gap-1", className)}>
      {label && <label htmlFor={selectId} className="text-sm font-medium text-ink">{label}</label>}
      <select
        ref={ref}
        id={selectId}
        aria-invalid={!!error || undefined}
        className={cx(
          "w-full min-h-tap rounded-control border bg-surface px-3 text-base text-ink",
          "focus:outline-none focus:ring-2 focus:ring-accent",
          error ? "border-danger" : "border-line",
        )}
        {...rest}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error && <p className="text-sm text-danger">{error}</p>}
    </div>
  );
});

export default Select;
