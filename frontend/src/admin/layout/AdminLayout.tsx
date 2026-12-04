import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

type NavItem = { label: string; to: string; icon: string; end?: boolean };

const navGroups: { heading: string; items: NavItem[] }[] = [
  {
    heading: "OVERVIEW",
    items: [
      { label: "Dashboard", to: "/admin", icon: "📊", end: true },
      { label: "Analytics", to: "/admin/analytics", icon: "📈" },
    ],
  },
  {
    heading: "CATALOGUE",
    items: [
      { label: "Products", to: "/admin/products", icon: "💍" },
      { label: "Market Rates", to: "/admin/market-rate", icon: "📉" },
      { label: "Pricing & Charges", to: "/admin/pricing", icon: "💰" },
    ],
  },
  {
    heading: "COMMERCE",
    items: [
      { label: "Orders", to: "/admin/orders", icon: "📦" },
      { label: "Payments", to: "/admin/payments", icon: "💳" },
      { label: "Coupons", to: "/admin/coupons", icon: "🏷️" },
    ],
  },
  {
    heading: "CUSTOMERS",
    items: [
      { label: "Gold Schemes", to: "/admin/gold-schemes", icon: "🪙" },
      { label: "Custom Orders", to: "/admin/custom-orders", icon: "✏️" },
      { label: "Reviews & Q&A", to: "/admin/reviews", icon: "⭐" },
    ],
  },
  {
    heading: "COMMUNICATIONS",
    items: [
      { label: "WhatsApp & Notify", to: "/admin/notifications", icon: "💬" },
    ],
  },
  {
    heading: "SYSTEM",
    items: [
      { label: "Settings", to: "/admin/settings", icon: "⚙️" },
    ],
  },
];

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-30 w-64 flex flex-col bg-gray-900 text-white
          transform transition-transform duration-200 ease-in-out
          lg:static lg:translate-x-0
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700">
          <div>
            <p className="text-xs text-amber-400 font-semibold tracking-widest uppercase">
              Annapurna
            </p>
            <p className="text-sm font-bold text-white">Admin Panel</p>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white"
          >
            ✕
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {navGroups.map((group) => (
            <div key={group.heading}>
              <p className="mb-1 px-2 text-[10px] font-semibold tracking-wider text-gray-500 uppercase">
                {group.heading}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }: { isActive: boolean }) =>
                        [
                          "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                          isActive
                            ? "bg-amber-600 text-white font-medium"
                            : "text-gray-300 hover:bg-gray-800 hover:text-white",
                        ].join(" ")
                      }
                    >
                      <span className="text-base leading-none">{item.icon}</span>
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-700 px-4 py-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <span>🚪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Top bar */}
        <header className="flex items-center justify-between bg-white border-b border-gray-200 px-4 py-3 lg:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-gray-500 hover:text-gray-700"
          >
            ☰
          </button>
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-gray-400">Admin</span>
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-semibold text-sm">
              A
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
