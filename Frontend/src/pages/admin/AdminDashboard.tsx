import { Link } from "react-router-dom";
import SiteExperienceCard from "../../components/admin/SiteExperienceCard";

export default function AdminDashboard() {
  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>

      <SiteExperienceCard />

      {/* --------------------------------
         Other Admin Areas (OVERVIEW)
         -------------------------------- */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { to: "/admin/orders", icon: "📦", label: "Orders", desc: "View and track all customer orders." },
          { to: "/admin/products", icon: "💍", label: "Products", desc: "Add and manage jewellery listings." },
          { to: "/admin/rates", icon: "📉", label: "Rate Centre", desc: "Gold, silver, diamond and gemstone rates." },
          { to: "/admin/payments", icon: "💳", label: "Payments", desc: "View all payment transactions." },
          { to: "/admin/coupons", icon: "🏷️", label: "Coupons", desc: "Manage promotions and discount codes." },
          { to: "/admin/gold-schemes", icon: "🪙", label: "Gold Schemes", desc: "Manage customer savings schemes." },
          { to: "/admin/reviews", icon: "⭐", label: "Reviews & Q&A", desc: "Moderate product reviews and Q&A." },
          { to: "/admin/notifications", icon: "💬", label: "WhatsApp", desc: "Send messages and view notification logs." },
          { to: "/admin/analytics", icon: "📈", label: "Analytics", desc: "Revenue charts and business insights." },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="bg-white rounded-xl border p-5 hover:shadow-md transition flex items-start gap-3"
          >
            <span className="text-2xl">{item.icon}</span>
            <div>
              <h3 className="font-semibold text-gray-800 mb-0.5">{item.label}</h3>
              <p className="text-sm text-gray-500">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
