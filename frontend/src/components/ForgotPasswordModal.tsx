import { useEffect, useRef, useState } from "react";

interface ForgotPasswordModalProps {
  show: boolean;
  onClose: () => void;
}

export default function ForgotPasswordModal({
  show,
  onClose,
}: ForgotPasswordModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);
  const [useMobile, setUseMobile] = useState(true);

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/30">
      <div
        className="bg-white p-6 rounded-xl shadow-xl w-full max-w-md relative"
        ref={modalRef}
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
        >
          ✕
        </button>

        <h2 className="text-2xl font-bold mb-4 text-center text-yellow-700">
          Forgot Password
        </h2>

        {useMobile ? (
          <form className="space-y-4">
            <input
              type="text"
              placeholder="Mobile Number"
              className="w-full px-4 py-2 border rounded"
            />
            <button className="w-full bg-yellow-600 text-white py-2 rounded hover:bg-yellow-700">
              Send OTP
            </button>
          </form>
        ) : (
          <form className="space-y-4">
            <input
              type="email"
              placeholder="Email Address"
              className="w-full px-4 py-2 border rounded"
            />
            <button className="w-full bg-yellow-600 text-white py-2 rounded hover:bg-yellow-700">
              Send Reset Link
            </button>
          </form>
        )}

        <div className="mt-4 text-sm text-center text-gray-600">
          <span
            onClick={() => setUseMobile(!useMobile)}
            className="cursor-pointer hover:underline"
          >
            {useMobile ? "Use Email" : "Use Mobile Number"}
          </span>
        </div>
      </div>
    </div>
  );
}
