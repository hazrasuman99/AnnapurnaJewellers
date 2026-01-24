import { Routes, Route } from "react-router-dom";

import Home from "../pages/Home";
import Products from "../pages/Products";
import About from "../pages/About";
import VerifyEmail from "../pages/VerifyEmail";

// Admin page (we will create this next)
import AdminRoute from "./AdminRoute";
import CreateProduct from "../pages/admin/CreateProduct";
import AdminDashboard from "../pages/admin/AdminDashboard";
import MarketRate from "../pages/admin/MarketRate";
import AdminSettings from "../pages/admin/AdminSettings";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Home />} />
      <Route path="/products" element={<Products />} />
      <Route path="/about" element={<About />} />

      {/* Email verification */}
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* Admin routes (flat for now) */}
      <Route path="/admin" element={<AdminRoute />}>
        <Route index element={<AdminDashboard />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="create-product" element={<CreateProduct />} />
        <Route path="market-rate" element={<MarketRate />} />
      </Route>
    </Routes>
  );
}
