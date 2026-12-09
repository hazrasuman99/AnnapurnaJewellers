import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../utils/axios";

type Step = "form" | "success" | "invalid";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const uid   = searchParams.get("uid") ?? "";
  const token = searchParams.get("token") ?? "";

  const [step, setStep] = useState<Step>("form");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm]   = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);

  useEffect(() => {
    if (!uid || !token) setStep("invalid");
  }, [uid, token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/reset-password", { uid, token, newPassword: password });
      setStep("success");
    } catch (err: any) {
      const msg = err?.response?.data;
      if (typeof msg === "string") {
        setError(msg);
      } else {
        setError("Reset link is invalid or has expired. Please request a new one.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 bg-[color:var(--bg-primary)]">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">

        {/* Invalid / missing token */}
        {step === "invalid" && (
          <div className="text-center">
            <div className="text-5xl mb-4">🔗</div>
            <h2 className="text-2xl font-bold text-red-600 mb-2">Invalid Link</h2>
            <p className="text-gray-500 text-sm mb-6">
              This reset link is missing required parameters. Please request a new one.
            </p>
            <Link
              to="/"
              className="inline-block w-full text-center bg-yellow-600 text-white py-3 rounded-xl hover:bg-yellow-700 transition-colors font-medium"
            >
              Back to Home
            </Link>
          </div>
        )}

        {/* Form */}
        {step === "form" && (
          <>
            <h2 className="text-2xl font-bold mb-2 text-center text-yellow-700">
              Reset Password
            </h2>
            <p className="text-sm text-gray-500 text-center mb-6">
              Choose a new password for your Annapurna Jewellers account.
            </p>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Confirm Password
                </label>
                <input
                  type="password"
                  placeholder="Repeat your new password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  className="w-full border border-gray-200 rounded-xl px-4 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-yellow-600 text-white py-3 rounded-xl hover:bg-yellow-700 disabled:opacity-60 transition-colors font-medium"
              >
                {loading ? "Resetting…" : "Reset Password"}
              </button>
            </form>
          </>
        )}

        {/* Success */}
        {step === "success" && (
          <div className="text-center">
            <div className="text-5xl mb-4">✅</div>
            <h2 className="text-2xl font-bold text-green-700 mb-2">Password Reset!</h2>
            <p className="text-gray-500 text-sm mb-6">
              Your password has been updated successfully. You can now log in with your new password.
            </p>
            <Link
              to="/"
              className="inline-block w-full text-center bg-yellow-600 text-white py-3 rounded-xl hover:bg-yellow-700 transition-colors font-medium"
            >
              Back to Home
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
