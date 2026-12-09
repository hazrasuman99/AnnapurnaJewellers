import { useEffect, useId, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import { useModalDismiss } from "../../hooks/useModalDismiss";
import { cx } from "../../lib/cx";
import CloseButton from "./CloseButton";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  /** Pinned footer (e.g. Apply / Save buttons). */
  footer?: ReactNode;
  /** "auto" fits content (max 90% of screen); "full" takes the whole phone screen. */
  height?: "auto" | "full";
  /** Disable backdrop/Escape/swipe dismissal (e.g. while a nested popup is open). */
  dismissible?: boolean;
}

/**
 * The one overlay: a bottom sheet on phones (drag handle, swipe down to close)
 * and a centred dialog from `md` up. Closes on backdrop tap, Escape, swipe or the close button.
 */
export default function Sheet({ open, onClose, title, children, footer, height = "auto", dismissible = true }: SheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const startY = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const noop = () => {};
  const onBackdropClick = useModalDismiss(open && dismissible, dismissible ? onClose : noop);

  // Lock page scroll and move focus into the sheet while open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const lastFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      lastFocused?.focus?.();
    };
  }, [open]);

  useEffect(() => { if (!open) setDragY(0); }, [open]);

  if (!open) return null;

  const onTouchStart = (e: TouchEvent) => { startY.current = e.touches[0].clientY; };
  const onTouchMove = (e: TouchEvent) => {
    if (startY.current == null || !dismissible) return;
    setDragY(Math.max(0, e.touches[0].clientY - startY.current));
  };
  const onTouchEnd = () => {
    if (dragY > 100) onClose();
    setDragY(0);
    startY.current = null;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-sheet flex items-end md:items-center justify-center bg-scrim/40 animate-[fadeIn_150ms_ease-out]"
      onClick={onBackdropClick}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        tabIndex={-1}
        style={{ transform: dragY ? `translateY(${dragY}px)` : undefined }}
        className={cx(
          "relative w-full md:max-w-lg bg-surface text-ink shadow-raised outline-none flex flex-col",
          "rounded-t-sheet md:rounded-sheet transition-transform",
          height === "full" ? "h-[100dvh] md:h-auto md:max-h-[85vh] rounded-t-none md:rounded-sheet" : "max-h-[90dvh] md:max-h-[85vh]",
        )}
      >
        {/* Drag handle (phones) */}
        <div className="md:hidden pt-2 pb-1 flex justify-center" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
          <span className="h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />
        </div>
        <div
          className="flex items-center gap-3 px-5 pt-2 md:pt-5 pb-3"
          onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
        >
          {title && <h2 id={titleId} className="flex-1 text-lg font-semibold">{title}</h2>}
          <CloseButton placement="inline" onClick={onClose} className="ml-auto" />
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-line px-5 pt-3 pb-[calc(12px+var(--safe-bottom))] md:pb-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}
