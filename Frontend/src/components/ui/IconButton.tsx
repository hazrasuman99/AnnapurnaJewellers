import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Required: icon-only buttons need an accessible name. */
  label: string;
  icon: ReactNode;
  /** Small number badge, e.g. cart count. */
  badge?: number;
  variant?: "plain" | "soft";
}

/** Icon-only button with a 44 px touch target. */
const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, badge, variant = "plain", className, type = "button", ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cx(
        "relative inline-flex items-center justify-center min-h-tap min-w-tap rounded-full text-ink transition",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        variant === "soft" ? "bg-page-alt hover:bg-accent-soft" : "hover:bg-page-alt",
        className,
      )}
      {...rest}
    >
      <span aria-hidden="true" className="text-xl leading-none">{icon}</span>
      {badge != null && badge > 0 && (
        <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-on-accent text-[11px] font-semibold flex items-center justify-center">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </button>
  );
});

export default IconButton;
