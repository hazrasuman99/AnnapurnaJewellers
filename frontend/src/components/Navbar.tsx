import { Link, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useCart } from "../cart/contexts/CartContext";
import ContactModal from "../components/ContactModal";
import StoreLocationModal from "../components/StoreLocationModal";

type Props = {
  onLoginClick: () => void;
  onSignUpClick: () => void;
};

function getGreeting(name?: string) {
  const hour = new Date().getHours();

  let greeting = "Welcome";
  let emoji = "✨";

  if (hour >= 5 && hour < 12) {
    greeting = "Good Morning";
    emoji = "☀️";
  } else if (hour >= 12 && hour < 17) {
    greeting = "Good Afternoon";
    emoji = "🌤️";
  } else if (hour >= 17 && hour < 22) {
    greeting = "Good Evening";
    emoji = "✨";
  } else {
    greeting = "Welcome";
    emoji = "🌙";
  }

  return `${greeting}, ${name || "there"} ${emoji}`;
}

export default function Navbar({ onLoginClick, onSignUpClick }: Props) {
  const { isAuthenticated, user, logout } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  const [showContact, setShowContact] = useState(false);
  const [showStore, setShowStore] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/products?search=${encodeURIComponent(q)}`);
      setShowSearch(false);
      setSearchQuery("");
    }
  };

  const openSearch = () => {
    setShowSearch(true);
    setTimeout(() => searchInputRef.current?.focus(), 50);
  };

  const displayName =
    user?.name || (user?.role === "Admin" ? "Admin" : "there");

  const greetingText = getGreeting(displayName);

  useEffect(() => {
    return () => document.body.classList.remove("overflow-hidden");
  }, []);

  const linkClass = `
    relative inline-block
    after:absolute after:left-0 after:-bottom-1
    after:h-[1.5px] after:w-0
    after:bg-[color:var(--accent)]
    after:transition-all after:duration-300
    hover:after:w-full
  `;

  return (
    <>
      <nav
        className="
          sticky top-0 z-50
          shadow-sm
          bg-[color:var(--bg-primary)]
          text-[color:var(--text-primary)]
        "
      >
        {/* ── Search Bar (expands below nav) ── */}
        {showSearch && (
          <div className="border-b border-gray-100 bg-[color:var(--bg-primary)] px-4 py-2">
            <form
              onSubmit={handleSearchSubmit}
              className="max-w-2xl mx-auto flex items-center gap-2"
            >
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rings, necklaces, bangles…"
                className="
                  flex-1 border border-gray-200 rounded-full
                  px-5 py-2 text-sm text-gray-800 placeholder-gray-400
                  focus:outline-none focus:ring-2 focus:ring-[color:var(--accent)] focus:border-transparent
                "
              />
              <button
                type="submit"
                className="bg-[color:var(--accent)] text-white rounded-full px-5 py-2 text-sm font-medium hover:brightness-110 transition"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => { setShowSearch(false); setSearchQuery(""); }}
                className="text-gray-400 hover:text-gray-600 text-xl px-1"
                aria-label="Close search"
              >
                ✕
              </button>
            </form>
          </div>
        )}

        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          {/* Brand */}
          <Link to="/" className="text-xl font-bold text-[color:var(--accent)]">
            Annapurna Jewellers
          </Link>

          {/* Right Side */}
          <div className="flex items-center gap-6 text-sm">
            {/* Links */}
            <div className="hidden md:flex items-center gap-6">
              {/* Search icon */}
              <button
                onClick={openSearch}
                className={`${linkClass} text-base`}
                aria-label="Open search"
                title="Search"
              >
                🔍
              </button>

              <Link to="/products" className={linkClass}>
                Products
              </Link>

              <Link to="/about" className={linkClass}>
                About
              </Link>

              <button
                onClick={() => setShowContact(true)}
                className={linkClass}
              >
                Contact
              </button>

              <button onClick={() => setShowStore(true)} className={linkClass}>
                📍 Visit Store
              </button>

              {/* ✅ Cart Link */}
              <Link to="/cart" className={`${linkClass} relative`}>
                Cart
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-3 flex h-4 w-4 items-center justify-center rounded-full bg-[color:var(--accent)] text-[10px] font-bold text-white">
                    {totalItems > 9 ? "9+" : totalItems}
                  </span>
                )}
              </Link>
            </div>

            {/* Auth */}
            {!isAuthenticated ? (
              <div className="hidden md:flex items-center gap-4">
                <button onClick={onLoginClick} className={linkClass}>
                  Login
                </button>
                <button onClick={onSignUpClick} className={linkClass}>
                  Sign Up
                </button>
              </div>
            ) : (
              <div className="relative">
                <button
                  onClick={() => setShowMenu((v) => !v)}
                  className="
                    font-semibold
                    text-[color:var(--accent)]
                    transition
                    hover:opacity-80
                    whitespace-nowrap
                  "
                >
                  {greetingText} ▾
                </button>

                {showMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border rounded-md shadow-lg text-sm z-50">
                    {user?.role === "Admin" ? (
                      <>
                        <Link
                          to="/admin"
                          className="block px-4 py-2 hover:bg-gray-100"
                        >
                          Dashboard
                        </Link>

                        <Link
                          to="/admin/settings"
                          className="block px-4 py-2 hover:bg-gray-100"
                        >
                          Admin Settings
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/account"
                          className="block px-4 py-2 hover:bg-gray-100"
                        >
                          My Account
                        </Link>

                        <Link
                          to="/account/orders"
                          className="block px-4 py-2 hover:bg-gray-100"
                        >
                          My Orders
                        </Link>

                        {/* ✅ Cart in dropdown */}
                        <Link
                          to="/cart"
                          className="flex items-center justify-between px-4 py-2 hover:bg-gray-100"
                        >
                          <span>Cart</span>
                          {totalItems > 0 && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[color:var(--accent)] text-[10px] font-bold text-white">
                              {totalItems > 9 ? "9+" : totalItems}
                            </span>
                          )}
                        </Link>
                      </>
                    )}

                    <button
                      onClick={logout}
                      className="w-full text-left px-4 py-2 hover:bg-gray-100 text-red-600"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Modals */}
      <ContactModal open={showContact} onClose={() => setShowContact(false)} />
      <StoreLocationModal
        open={showStore}
        onClose={() => setShowStore(false)}
      />
    </>
  );
}
