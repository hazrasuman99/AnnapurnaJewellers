import { Outlet, useLocation } from "react-router-dom";
import AccountMobileMenu from "./AccountMobileMenu";
import AccountSidebar from "./AccountSidebar";

const AccountLayout = () => {
  const isHome = useLocation().pathname.replace(/\/$/, "") === "/account";
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-4 md:py-8">
        {isHome && <AccountMobileMenu />}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Sidebar */}
          <aside className="hidden md:block md:col-span-1">
            <AccountSidebar />
          </aside>

          {/* Main Content */}
          <main className="md:col-span-3 min-w-0 rounded-lg bg-white p-4 md:p-6 shadow-sm">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default AccountLayout;
