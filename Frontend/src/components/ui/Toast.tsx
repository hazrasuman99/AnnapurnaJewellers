import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { cx } from "../../lib/cx";

type ToastTone = "success" | "error" | "info";
interface ToastItem { id: number; message: string; tone: ToastTone; }

interface ToastApi {
  show: (message: string, tone?: ToastTone) => void;
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const toneClass: Record<ToastTone, string> = {
  success: "bg-success text-on-accent",
  error: "bg-danger text-on-accent",
  info: "bg-ink text-page",
};

/** Wrap the app once (main.tsx). Toasts sit above the bottom bar and safe area. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const show = useCallback((message: string, tone: ToastTone = "info") => {
    const id = nextId.current++;
    setItems((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), 3500);
  }, []);

  const api: ToastApi = {
    show,
    success: (m) => show(m, "success"),
    error: (m) => show(m, "error"),
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="fixed inset-x-0 z-toast flex flex-col items-center gap-2 px-4 pointer-events-none bottom-[calc(var(--bottombar-h)+12px+var(--safe-bottom))] md:bottom-6"
      >
        {items.map((t) => (
          <div key={t.id} role="status" className={cx("pointer-events-auto max-w-md w-full md:w-auto px-4 py-3 rounded-control shadow-raised text-sm", toneClass[t.tone])}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** const toast = useToast(); toast.success("Added to cart"); */
export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
