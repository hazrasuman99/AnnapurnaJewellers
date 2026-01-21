import { Link } from "react-router-dom";
import { useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";

type Props = {
  onLoginClick: () => void;
  onSignUpClick: () => void;
};

export default function Navbar({ onLoginClick, onSignUpClick }: Props) {
  const { isAuthenticated, role, logout } = useAuth(); // ✅ read role

  useEffect(() => {
    return () => document.body.classList.remove("overflow-hidden");
  }, []);

  return (
    <nav className="bg-white shadow p-4 sticky top-0 z-50">
      <div className="container mx-auto flex justify-between items-center">
        {/* Brand */}
        <Link to="/" className="text-xl font-bold text-yellow-700">
          Annapurna Jewellers
        </Link>

        {/* Right side */}
        <div className="space-x-6 text-sm flex items-center">
          <Link to="/products" className="hover:text-yellow-600">
            Products
          </Link>
          <Link to="/about" className="hover:text-yellow-600">
            About
          </Link>
          <Link to="/contact" className="hover:text-yellow-600">
            Contact
          </Link>

          {!isAuthenticated ? (
            <>
              <button onClick={onLoginClick} className="hover:text-yellow-600">
                Login
              </button>
              <button onClick={onSignUpClick} className="hover:text-yellow-600">
                Sign Up
              </button>
            </>
          ) : (
            <>
              <span className="text-green-700 font-semibold">
                Welcome, {role}
              </span>

              {/* 🔑 ADMIN LINK */}
              {role === "Admin" && (
                <Link
                  to="/admin"
                  className="px-3 py-1 rounded bg-yellow-600 text-white hover:bg-yellow-700"
                >
                  Admin
                </Link>
              )}

              <button onClick={logout} className="hover:text-red-600">
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
