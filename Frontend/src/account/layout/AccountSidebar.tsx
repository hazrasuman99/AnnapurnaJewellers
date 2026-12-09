import { NavLink } from "react-router-dom";

export type MenuItem = { label: string; to: string; end?: boolean; icon?: string };

export const menuGroups: { heading: string; items: MenuItem[] }[] = [
  {
    heading: "MY ACCOUNT",
    items: [
      { label: "Dashboard", to: "/account", end: true },
      { icon: "📦", label: "My Orders", to: "/account/orders" },
      { icon: "♡", label: "Wishlist", to: "/account/wishlist" },
    ],
  },
  {
    heading: "JEWELLERY SERVICES",
    items: [
      { icon: "🪙", label: "Gold Savings Scheme", to: "/account/gold-scheme" },
      { icon: "✏️", label: "Custom Jewellery", to: "/account/custom-orders" },
    ],
  },
  {
    heading: "PROFILE",
    items: [
      { icon: "📍", label: "Addresses", to: "/account/addresses" },
      { icon: "👪", label: "Family Profiles", to: "/account/family" },
      { icon: "💳", label: "Payments", to: "/account/payments" },
      { icon: "⚙️", label: "Settings", to: "/account/settings" },
    ],
  },
];

const AccountSidebar = () => {
  return (
    <nav className="rounded-lg bg-white p-4 shadow-sm">
      {menuGroups.map((group) => (
        <div key={group.heading} className="mb-4 last:mb-0">
          <h2 className="mb-2 px-3 text-xs font-semibold tracking-wider text-gray-400">
            {group.heading}
          </h2>
          <ul className="space-y-0.5">
            {group.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    [
                      "block rounded-md px-3 py-2 text-sm transition-colors",
                      isActive
                        ? "bg-amber-50 font-medium text-amber-900"
                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                    ].join(" ")
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
};

export default AccountSidebar;
