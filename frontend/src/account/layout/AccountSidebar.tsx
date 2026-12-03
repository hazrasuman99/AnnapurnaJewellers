import { NavLink } from "react-router-dom";

const menuItems = [
  { label: "Dashboard", to: "/account" },
  { label: "My Orders", to: "/account/orders" },
  { label: "Addresses", to: "/account/addresses" },
  { label: "Family Profiles", to: "/account/family" },
  { label: "Payments", to: "/account/payments" },
  { label: "Settings", to: "/account/settings" },
];

const AccountSidebar = () => {
  return (
    <nav className="rounded-lg bg-white p-4 shadow-sm">
      <h2 className="mb-4 text-sm font-semibold tracking-wide text-gray-500">
        MY ACCOUNT
      </h2>

      <ul className="space-y-1">
        {menuItems.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end
              className={({ isActive }) =>
                [
                  "block rounded-md px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "bg-gray-100 font-medium text-gray-900"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900",
                ].join(" ")
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default AccountSidebar;
