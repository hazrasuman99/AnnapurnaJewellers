import { useEffect, useRef, useState } from "react";
// import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";

interface SignUpModalProps {
  show: boolean;
  onClose: () => void;
}

export default function SignUpModal({ show, onClose }: SignUpModalProps) {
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

  const handleGoogleSuccess = (credentialResponse: any) => {
    const token = credentialResponse?.credential;
    const user = jwtDecode(token);
    console.log("Google user:", user);

    setTimeout(() => {
      alert("Signed up successfully via Google!");
      onClose();
    }, 1500);
  };

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm bg-black/30 animate-fade-in">
      <div
        className="bg-white p-6 rounded-xl shadow-xl w-full max-w-md relative animate-fade-in"
        ref={modalRef}
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 text-gray-500 hover:text-gray-700"
        >
          ✕
        </button>

        <h2 className="text-2xl font-bold mb-4 text-center text-yellow-700">
          Sign Up
        </h2>

        <form className="space-y-4">
          <input
            type="text"
            placeholder="Full Name"
            className="w-full px-4 py-2 border rounded"
          />
          <input
            type="email"
            placeholder="Email"
            className="w-full px-4 py-2 border rounded"
          />
          <input
            type="text"
            placeholder="Phone Number"
            className="w-full px-4 py-2 border rounded"
          />
          <input
            type="password"
            placeholder="Password"
            className="w-full px-4 py-2 border rounded"
          />
          <input
            type="password"
            placeholder="Confirm Password"
            className="w-full px-4 py-2 border rounded"
          />
          <button className="w-full bg-yellow-600 text-white py-2 rounded hover:bg-yellow-700">
            Sign Up
          </button>
        </form>

        <hr className="my-6" />

        {/* Uncomment below when GoogleOAuthProvider is set up in App.tsx */}
        {/* <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => alert("Google Sign Up Failed")}
          />
        </div> */}
      </div>
    </div>
  );
}
