import { useState, useEffect } from "react";
import api from "../utils/axios";
import CloseButton from "./ui/CloseButton";

interface SignUpModalProps {
  show: boolean;
  onClose: () => void;
}

export default function SignUpModal({ show, onClose }: SignUpModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!show) {
      setFullName("");
      setEmail("");
      setPhoneNumber("");
      setPassword("");
      setError(null);
      setLoading(false);
      setSuccess(false);
    }
  }, [show]);

  if (!show) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName || !email || !phoneNumber || !password) {
      setError("All fields are required");
      return;
    }

    try {
      setLoading(true);

      await api.post("/auth/register", {
        fullName,
        email,
        phoneNumber,
        password,
      });

      setSuccess(true);
    } catch (err: any) {
      setError(
        err?.response?.data ||
          err?.message ||
          "Sign up failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-sheet flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="relative bg-white rounded-t-sheet md:rounded-2xl shadow-xl w-full max-w-md p-6 pb-[calc(24px+var(--safe-bottom))] md:pb-6 max-h-[92dvh] overflow-y-auto">
        <CloseButton onClick={onClose} />

        {/* ── Success state ── */}
        {success ? (
          <div className="text-center py-4">
            <div className="text-5xl mb-4">📧</div>
            <h2 className="text-2xl font-bold mb-2 text-yellow-700">Almost there!</h2>
            <p className="text-gray-600 text-sm leading-relaxed mb-6">
              We've sent a verification link to{" "}
              <span className="font-medium text-gray-800">{email}</span>. Click the link in your inbox to activate your account.
            </p>
            <p className="text-xs text-gray-400 mb-6">
              Check your spam folder if you don't see it within a few minutes.
            </p>
            <button
              onClick={onClose}
              className="w-full bg-yellow-600 text-white py-3 rounded-xl hover:bg-yellow-700 transition-colors font-medium"
            >
              Got it
            </button>
          </div>
        ) : (
          <>
            <h2 className="text-3xl font-bold mb-6 text-center text-yellow-700">
              Create Account
            </h2>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-2 text-center text-red-700 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                placeholder="Full Name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
              />

              <input
                type="email" autoComplete="email"
                placeholder="Email Address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
              />

              <input
                type="tel" autoComplete="tel" inputMode="tel"
                placeholder="Phone Number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
              />

              <input
                type="password" autoComplete="new-password"
                placeholder="Password (min. 8 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
              />

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-600 text-white py-3 rounded-xl hover:bg-yellow-700 disabled:opacity-60 transition-colors font-medium"
              >
                {loading ? "Creating account…" : "Sign Up"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
