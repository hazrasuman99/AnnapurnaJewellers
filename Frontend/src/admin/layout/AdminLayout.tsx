import { useState } from "react";
import { Link, NavLink, Outlet, matchPath, useLocation, useNavigate } from "react-router-dom";
import { useResponsiveTables } from "./useResponsiveTables";
import { useAuth } from "../../contexts/AuthContext";
import CloseButton from "../../components/ui/CloseButton";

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
      { label: "Rate Centre", to: "/admin/rates", icon: "📉" },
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
];

/** Phone bottom tabs: the sections staff open most; everything else is under Menu. */
const PHONE_TABS = [
  { label: "Home", to: "/admin", icon: "📊", end: true },
  { label: "Orders", to: "/admin/orders", icon: "📦" },
  { label: "Products", to: "/admin/products", icon: "💍" },
  { label: "Rates", to: "/admin/rates", icon: "📉" },
];

/** Screens that are not in the menu but need a title (and a back arrow) on phones. */
const EXTRA_SCREENS: NavItem[] = [
  { label: "New product", to: "/admin/create-product", icon: "➕" },
];

function sectionFor(pathname: string): NavItem | undefined {
  const extra = EXTRA_SCREENS.find((i) => pathname === i.to);
  if (extra) return { ...extra, to: "/admin/products" };
  const all = navGroups.flatMap((g) => g.items);
  return all.find((i) => matchPath({ path: i.to, end: true }, pathname))
    ?? all.filter((i) => !i.end).find((i) => pathname.startsWith(i.to + "/"));
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const section = sectionFor(pathname);
  const isSubPage = !!section && pathname !== section.to;
  const mainRef = useResponsiveTables(pathname);
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="flex h-[100dvh] bg-gray-50 overflow-hidden">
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
          <CloseButton
            placement="inline"
            size="sm"
            label="Close menu"
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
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
                          "flex items-center gap-2.5 rounded-lg px-3 py-2.5 lg:py-2 text-sm transition-colors",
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
        <header className="flex items-center justify-between gap-2 bg-white border-b border-gray-200 px-4 py-2 lg:py-3 lg:px-6 pt-[max(0.5rem,var(--safe-top))]">
          {isSubPage ? (
            <button onClick={() => navigate(-1)} aria-label="Back" className="lg:hidden min-h-tap min-w-tap -ml-2 text-3xl leading-none text-gray-600">‹</button>
          ) : (
            <button onClick={() => setSidebarOpen(true)} aria-label="Open menu" className="lg:hidden min-h-tap min-w-tap -ml-2 text-xl text-gray-600">☰</button>
          )}
          <h1 className="lg:hidden flex-1 truncate text-base font-semibold text-gray-900">{EXTRA_SCREENS.find((i) => i.to === pathname)?.label ?? section?.label ?? "Admin"}</h1>
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-xs text-gray-400">Admin</span>
            <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 font-semibold text-sm">
              A
            </div>
          </div>
        </header>

        {/* Page content */}
        <main ref={mainRef} className="admin-main flex-1 min-w-0 overflow-y-auto">
          <Outlet />
        </main>

        {/* Phone bottom tabs */}
        <nav aria-label="Admin" className="lg:hidden shrink-0 bg-white border-t border-gray-200 pb-[var(--safe-bottom)]">
          <ul className="grid grid-cols-5 h-[var(--bottombar-h)]">
            {PHONE_TABS.map((t) => {
              const active = t.end ? pathname === t.to : pathname.startsWith(t.to);
              return (
                <li key={t.to}>
                  <Link to={t.to} aria-current={active ? "page" : undefined} className="no-underline h-full flex flex-col items-center justify-center gap-1">
                    <span aria-hidden="true" className="text-xl leading-none">{t.icon}</span>
                    <span className={`text-[11px] ${active ? "font-semibold text-amber-700" : "text-gray-500"}`}>{t.label}</span>
                  </Link>
                </li>
              );
            })}
            <li>
              <button type="button" onClick={() => setSidebarOpen(true)} className="h-full w-full flex flex-col items-center justify-center gap-1">
                <span aria-hidden="true" className="text-xl leading-none">☰</span>
                <span className="text-[11px] text-gray-500">Menu</span>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </div>
  );
}
