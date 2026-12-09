import { useEffect, useRef, useState } from "react";
import api from "../utils/axios";
import CloseButton from "./ui/CloseButton";

interface ForgotPasswordModalProps {
  show: boolean;
  onClose: () => void;
}

type Step =
  | "request"   // Enter email → send reset link
  | "sent"      // Link sent confirmation
  | "reset"     // User clicked link in email and arrived back — not needed here
  ;

export default function ForgotPasswordModal({
  show,
  onClose,
}: ForgotPasswordModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  const [step, setStep] = useState<Step>("request");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ── Reset state when modal is hidden ── */
  useEffect(() => {
    if (!show) {
      setStep("request");
      setEmail("");
      setError(null);
      setLoading(false);
    }
  }, [show]);

  /* ── Keyboard / click-outside ── */
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (show) {
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleEsc);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleEsc);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [show, onClose]);

  if (!show) return null;

  /* ── Send reset link ── */
  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("Please enter your email address");
      return;
    }
    try {
      setLoading(true);
      await api.post("/auth/forgot-password", { email: email.trim() });
      setStep("sent");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-sheet flex items-end md:items-center justify-center backdrop-blur-sm bg-black/30">
      <div
        className="bg-white p-6 pb-[calc(24px+var(--safe-bottom))] md:pb-6 rounded-t-sheet md:rounded-2xl shadow-xl w-full max-w-md relative max-h-[92dvh] overflow-y-auto"
        ref={modalRef}
      >
        <CloseButton onClick={onClose} />

        {/* ── Step: Request ── */}
        {step === "request" && (
          <>
            <h2 className="text-2xl font-bold mb-2 text-center text-yellow-700">
              Forgot Password
            </h2>
            <p className="text-sm text-gray-500 text-center mb-6">
              Enter the email address linked to your account and we'll send you a password reset link.
            </p>

            {error && (
              <p className="mb-4 text-sm text-red-600 text-center">{error}</p>
            )}

            <form onSubmit={handleRequestReset} className="space-y-4">
              <input
                type="email"
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-600 text-white py-3 rounded-xl hover:bg-yellow-700 disabled:opacity-60 transition-colors font-medium"
              >
                {loading ? "Sending…" : "Send Reset Link"}
              </button>
            </form>
          </>
        )}

        {/* ── Step: Sent ── */}
        {step === "sent" && (
          <div className="text-center py-4">
            <div className="text-5xl mb-4">📧</div>
            <h2 className="text-2xl font-bold mb-2 text-yellow-700">Check Your Inbox</h2>
            <p className="text-gray-600 text-sm leading-relaxed mb-6">
              If <span className="font-medium text-gray-800">{email}</span> is registered with us, you'll receive a reset link shortly. The link expires in 15 minutes.
            </p>
            <p className="text-xs text-gray-400 mb-6">
              Didn't receive it? Check your spam folder or{" "}
              <button
                onClick={() => setStep("request")}
                className="text-yellow-600 hover:underline"
              >
                try again
              </button>.
            </p>
            <button
              onClick={onClose}
              className="w-full border border-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-50 transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
