import { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import api, { apiErrorMessage } from "../utils/axios";
import GoogleSignInButton from "../auth/GoogleSignInButton";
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
  // Which sign-in methods the server has switched on
  const [providers, setProviders] = useState<{ googleClientId: string | null; phoneOtp: boolean } | null>(null);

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
    if (!show || providers) return;
    api.get("/auth/providers").then((r) => setProviders(r.data)).catch(() => setProviders({ googleClientId: null, phoneOtp: false }));
  }, [show, providers]);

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

  /** Every sign-in method ends here: keep the token, then a full page load as the user. */
  const finishSignIn = (token: string, role: UserRole) => {
    login(token, userFromToken(token, role));
    window.location.href = role === "Admin" ? "/admin" : "/";
    setTimeout(onClose, 200);
  };

  const handleGoogle = async (credential: string) => {
    setError(null);
    try {
      setLoading(true);
      const res = await api.post("/auth/google", { credential });
      const { token, role } = res.data as { token: string; role: UserRole };
      finishSignIn(token, role);
    } catch (err) {
      setError(apiErrorMessage(err, "Google sign-in failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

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

    if (phone.replace(/\D/g, "").length < 10) {
      setError("Enter a valid 10-digit mobile number");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/send-otp", {
        phoneNumber: phone,
      });
      setOtpSent(true);
      setOtp("");
      setCountdown(30);
    } catch (err) {
      setError(apiErrorMessage(err, "Couldn't send the code. Please try again."));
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

      finishSignIn(token, role);
    } catch (err) {
      setError(apiErrorMessage(err, "Invalid or expired code."));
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
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="6-digit code from SMS"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                className="w-full border rounded-md p-2 tracking-widest"
                autoFocus
              />
            )}

            {!otpSent ? (
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading}
                className="w-full bg-yellow-600 text-white py-2 rounded-md disabled:opacity-60"
              >
                {loading ? "Sending…" : "Send OTP"}
              </button>
            ) : (
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full bg-yellow-600 text-white py-2 rounded-md disabled:opacity-60"
              >
                {loading ? "Checking…" : "Verify OTP"}
              </button>
            )}

            {otpSent && (
              <div className="flex justify-between text-xs text-gray-500">
                <button type="button" className="hover:underline" onClick={() => { setOtpSent(false); setOtp(""); setError(null); }}>
                  Change number
                </button>
                {countdown > 0 ? (
                  <span>Resend code in {countdown}s</span>
                ) : (
                  <button type="button" className="text-yellow-700 hover:underline" onClick={handleSendOtp} disabled={loading}>
                    Resend code
                  </button>
                )}
              </div>
            )}
          </form>
        )}

        {providers?.googleClientId && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-gray-400">
              <span className="h-px flex-1 bg-gray-200" /> or <span className="h-px flex-1 bg-gray-200" />
            </div>
            <GoogleSignInButton clientId={providers.googleClientId} onCredential={handleGoogle} onError={setError} />
          </>
        )}

        <div className="mt-4 flex justify-between text-sm text-gray-600">
          {(providers?.phoneOtp || useOtp) ? (
            <button
              onClick={() => { setUseOtp((v) => !v); setError(null); }}
              className="text-yellow-600 hover:underline"
            >
              {useOtp ? "Login with Password" : "Login via OTP"}
            </button>
          ) : <span />}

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
