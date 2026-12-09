import { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import api from "../utils/axios";
import { useAuth, UserRole, AuthUser } from "../contexts/AuthContext";
import CloseButton from "./ui/CloseButton";

function userFromToken(token: string, role: UserRole): AuthUser {
  try {
    // The server issues .NET's long claim names; short ones are kept as fallbacks
    const decoded = jwtDecode<Record<string, string | undefined>>(token);
    const CLAIM = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/";
    return {
      id: decoded[CLAIM + "nameidentifier"] ?? decoded.sub ?? decoded.nameid ?? "",
      name: decoded[CLAIM + "name"] ?? decoded.name ?? decoded.unique_name ?? "User",
      role,
    };
  } catch {
    return { id: "", name: "User", role };
  }
}

interface LoginModalProps {
  show: boolean;
  onClose: () => void;
  onForgotPasswordClick: () => void;
}

export default function LoginModal({
  show,
  onClose,
  onForgotPasswordClick,
}: LoginModalProps) {
  const { login } = useAuth();

  // mode
  const [useOtp, setUseOtp] = useState(false);

  // email/password
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // otp
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ---------------------------------------------------- */
  /* Effects */
  /* ---------------------------------------------------- */

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (show) {
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", esc);
    }
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", esc);
    };
  }, [show, onClose]);

  useEffect(() => {
    if (!show) resetState();
  }, [show]);

  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [countdown]);

  const resetState = () => {
    setUseOtp(false);
    setEmail("");
    setPassword("");
    setPhone("");
    setOtp("");
    setOtpSent(false);
    setCountdown(0);
    setError(null);
    setLoading(false);
  };

  if (!show) return null;

  /* ---------------------------------------------------- */
  /* Email / Password Login */
  /* ---------------------------------------------------- */

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setLoading(true);

      const res = await api.post("/auth/login", {
        email,
        password,
      });

      const { token, role } = res.data as {
        token: string;
        role: UserRole;
      };

      login(token, userFromToken(token, role));
      window.location.href = role === "Admin" ? "/admin" : "/";
      setTimeout(onClose, 200);
    } catch (err: any) {
      setError(err?.response?.data || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------------------------------------- */
  /* OTP Login */
  /* ---------------------------------------------------- */

  const handleSendOtp = async () => {
    setError(null);

    if (!phone || phone.length < 10) {
      setError("Enter a valid phone number");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/send-otp", {
        phoneNumber: phone,
      });
      setOtpSent(true);
      setCountdown(60);
    } catch {
      setError("Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setLoading(true);

      const res = await api.post("/auth/verify-otp", {
        phoneNumber: phone,
        otp,
      });

      const { token, role } = res.data as {
        token: string;
        role: UserRole;
      };

      login(token, userFromToken(token, role));
      window.location.href = "/";
      setTimeout(onClose, 200);
    } catch {
      setError("Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------------------------------------- */
  /* UI */
  /* ---------------------------------------------------- */

  return (
    <div className="fixed inset-0 z-sheet flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="relative bg-white rounded-t-sheet md:rounded-2xl shadow-xl w-full max-w-md p-6 pb-[calc(24px+var(--safe-bottom))] md:pb-6 max-h-[92dvh] overflow-y-auto">
        <CloseButton onClick={onClose} />

        <h2 className="text-3xl font-bold mb-6 text-center text-yellow-700">
          Welcome Back
        </h2>

        {error && (
          <div className="mb-4 text-center text-red-600 text-sm">{error}</div>
        )}

        {/* EMAIL / PASSWORD */}
        {!useOtp && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <input
              type="email" autoComplete="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border rounded-md p-2"
              required
            />

            <input
              type="password" autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border rounded-md p-2"
              required
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-yellow-600 text-white py-2 rounded-md hover:bg-yellow-700"
            >
              {loading ? "Logging in..." : "Log In"}
            </button>
          </form>
        )}

        {/* OTP LOGIN */}
        {useOtp && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <input
              type="tel" autoComplete="tel" inputMode="tel"
              placeholder="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border rounded-md p-2"
              disabled={otpSent}
            />

            {otpSent && (
              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full border rounded-md p-2"
              />
            )}

            {!otpSent ? (
              <button
                type="button"
                onClick={handleSendOtp}
                className="w-full bg-yellow-600 text-white py-2 rounded-md"
              >
                Send OTP
              </button>
            ) : (
              <button
                type="submit"
                className="w-full bg-yellow-600 text-white py-2 rounded-md"
              >
                Verify OTP
              </button>
            )}

            {otpSent && countdown > 0 && (
              <div className="text-center text-xs text-gray-500">
                Resend OTP in {countdown}s
              </div>
            )}
          </form>
        )}

        <div className="mt-4 flex justify-between text-sm text-gray-600">
          <button
            onClick={() => setUseOtp((v) => !v)}
            className="text-yellow-600 hover:underline"
          >
            {useOtp ? "Login with Password" : "Login via OTP"}
          </button>

          {!useOtp && (
            <button
              onClick={onForgotPasswordClick}
              className="text-yellow-600 hover:underline"
            >
              Forgot Password?
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
