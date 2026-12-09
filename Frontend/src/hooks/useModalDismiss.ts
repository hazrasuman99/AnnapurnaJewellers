import { useEffect, type MouseEvent } from "react";

/**
 * Standard dismiss behaviour for simple modals:
 *  - Escape closes the modal
 *  - a click on the backdrop (not inside the dialog) closes it
 *
 * Usage: const onBackdropClick = useModalDismiss(open, onClose);
 *        <div className="fixed inset-0 ..." onClick={onBackdropClick}> ...
 */
export function useModalDismiss(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  return (e: MouseEvent<HTMLElement>) => {
    if (e.target === e.currentTarget) onClose();
  };
}
