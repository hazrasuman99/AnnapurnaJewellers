import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";

interface LoginModalProps {
  show: boolean;
  onClose: () => void;
  onForgotPasswordClick: () => void;
}

// ✅ Explicit role type
type UserRole = "Admin" | "Customer";

// ✅ JWT decode helper
function parseJwt(token: string): any {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(window.atob(base64));
}

export default function LoginModal({
  show,
  onClose,
  onForgotPasswordClick,
}: LoginModalProps) {
  const { login } = useAuth();

  const [useOtp, setUseOtp] = useState(false);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [password, setPassword] = useState("");

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (show) {
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleEsc);
    }

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleEsc);
    };
  }, [show, onClose]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((p) => p - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (!show) {
      setUseOtp(false);
      setMobile("");
      setOtp("");
      setOtpSent(false);
      setCountdown(0);
      setPassword("");
    }
  }, [show]);

  if (!show) return null;

  const handleSendOtp = () => {
    alert("OTP login not wired yet");
  };

  // ✅ FIXED LOGIN FLOW
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (useOtp) {
      alert("OTP login not implemented yet");
      return;
    }

    if (!mobile.includes("@") || password.trim().length === 0) {
      alert("Enter a valid email and password");
      return;
    }

    try {
      const res = await fetch("http://localhost:5002/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: mobile,
          password: password,
        }),
      });

      if (!res.ok) {
        throw new Error("Invalid email or password");
      }

      const data = await res.json();

      const decoded = parseJwt(data.token);
      const rawRole =
        decoded["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];

      if (rawRole !== "Admin" && rawRole !== "Customer") {
        throw new Error("Invalid role in token");
      }

      const role: UserRole = rawRole;

      // ✅ THIS NOW MATCHES AuthContext
      login(data.token, role);

      if (role === "Admin") {
        window.location.href = "/admin";
      } else {
        window.location.href = "/";
      }

      setTimeout(onClose, 300);
    } catch (err: any) {
      alert(err.message || "Login failed");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/40">
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <button
          onClick={onClose}
          className="absolute top-3 right-4 text-gray-500 text-2xl"
        >
          &times;
        </button>

        <h2 className="text-3xl font-bold mb-6 text-center text-yellow-700">
          Welcome Back
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Email Address
            </label>
            <input
              type="email"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="mt-1 block w-full border rounded-md p-2"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 block w-full border rounded-md p-2"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full bg-yellow-600 text-white py-2 rounded-md hover:bg-yellow-700"
          >
            Log In
          </button>
        </form>

        <div className="mt-4 flex justify-between text-sm text-gray-600">
          <button
            onClick={() => {
              setUseOtp((p) => !p);
              setOtpSent(false);
              setCountdown(0);
              setOtp("");
              setPassword("");
            }}
            className="text-yellow-600 hover:underline"
          >
            Login via OTP
          </button>

          <button
            onClick={onForgotPasswordClick}
            className="text-yellow-600 hover:underline"
          >
            Forgot Password?
          </button>
        </div>
      </div>
    </div>
  );
}
