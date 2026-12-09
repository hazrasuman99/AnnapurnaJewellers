import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftIcon?: ReactNode;
}

/** Text input with label, hint and error. 16 px text so iOS doesn't zoom on focus. */
const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, leftIcon, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const describedBy = error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className={cx("flex flex-col gap-1", className)}>
      {label && <label htmlFor={inputId} className="text-sm font-medium text-ink">{label}</label>}
      <div className="relative">
        {leftIcon && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden="true">{leftIcon}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy}
          className={cx(
            "w-full min-h-tap rounded-control border bg-surface px-3 text-base text-ink placeholder:text-ink-muted/70",
            "focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent",
            error ? "border-danger" : "border-line",
            !!leftIcon && "pl-10",
          )}
          {...rest}
        />
      </div>
      {error ? (
        <p id={`${inputId}-err`} className="text-sm text-danger">{error}</p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-sm text-ink-muted">{hint}</p>
      ) : null}
    </div>
  );
});

export default Input;
