import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext'; // Adjust path if needed

interface LoginModalProps {
  show: boolean;
  onClose: () => void;
  onForgotPasswordClick: () => void;
}

export default function LoginModal({
  show,
  onClose,
  onForgotPasswordClick, // ✅ FIXED: Added to destructured props
}: LoginModalProps) {
  const { login } = useAuth();

  const [useOtp, setUseOtp] = useState(false);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [password, setPassword] = useState('');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (show) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleEsc);
    }

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleEsc);
    };
  }, [show, onClose]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  useEffect(() => {
    if (!show) {
      setUseOtp(false);
      setMobile('');
      setOtp('');
      setOtpSent(false);
      setCountdown(0);
      setPassword('');
    }
  }, [show]);

  if (!show) return null;

  const handleSendOtp = () => {
    if (mobile.length !== 10 || !/^\d{10}$/.test(mobile)) {
      alert('Enter a valid 10-digit mobile number.');
      return;
    }
    setOtpSent(true);
    setCountdown(60);
    console.log(`OTP sent to +91-${mobile}`);
  };

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();

  if (useOtp) {
    alert("OTP login not wired yet");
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

    if (!data.token) {
      throw new Error("Token not returned from server");
    }

    // ✅ THIS IS THE CRITICAL LINE
    login(data.token);

    setTimeout(onClose, 300);
  } catch (err: any) {
    alert(err.message || "Login failed");
  }
};


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/40 animate-fade-in">
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6 animate-scale-in">
        <button
          onClick={onClose}
          className="absolute top-3 right-4 text-gray-500 hover:text-gray-700 text-2xl"
          aria-label="Close"
        >
          &times;
        </button>

        <h2 className="text-3xl font-bold mb-6 text-center text-yellow-700">
          Welcome Back
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {useOtp ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700">Mobile Number</label>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="Enter 10-digit mobile"
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2 shadow-sm focus:ring-yellow-500 focus:border-yellow-500"
                  required
                />
              </div>

              {!otpSent ? (
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="w-full bg-yellow-600 text-white py-2 rounded-md hover:bg-yellow-700"
                >
                  Send OTP
                </button>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Enter OTP</label>
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="OTP"
                      className="mt-1 block w-full border border-gray-300 rounded-md p-2 shadow-sm focus:ring-yellow-500 focus:border-yellow-500"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-yellow-600 text-white py-2 rounded-md hover:bg-yellow-700"
                  >
                    Login with OTP
                  </button>

                  <p className="text-center text-sm mt-2">
                    {countdown > 0 ? (
                      <span className="text-gray-500">Resend OTP in {countdown}s</span>
                    ) : (
                      <button
                        type="button"
                        className="text-yellow-600 hover:underline"
                        onClick={handleSendOtp}
                      >
                        Resend OTP
                      </button>
                    )}
                  </p>
                </>
              )}
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700">Email Address</label>
                <input
                  type="email"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2 shadow-sm focus:ring-yellow-500 focus:border-yellow-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1 block w-full border border-gray-300 rounded-md p-2 shadow-sm focus:ring-yellow-500 focus:border-yellow-500"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-yellow-600 text-white py-2 rounded-md hover:bg-yellow-700"
              >
                Log In
              </button>
            </>
          )}
        </form>

        <div className="mt-4 flex justify-between text-sm text-gray-600">
          <button
            onClick={() => {
              setUseOtp((prev) => !prev);
              setOtpSent(false);
              setCountdown(0);
              setOtp('');
              setPassword('');
            }}
            className="text-yellow-600 hover:underline"
          >
            {useOtp ? 'Use Email/Password Instead' : 'Login via OTP'}
          </button>

          {!useOtp && (
            <button
              type="button"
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
