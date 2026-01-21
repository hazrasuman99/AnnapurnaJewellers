import { Routes, Route } from "react-router-dom";

import Home from "../pages/Home";
import Products from "../pages/Products";
import About from "../pages/About";
import Contact from "../pages/Contact";

// Admin page (we will create this next)
import AdminRoute from "./AdminRoute";
import CreateProduct from "../pages/admin/CreateProduct";
import AdminDashboard from "../pages/admin/AdminDashboard";
import MarketRate from "../pages/admin/MarketRate";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Home />} />
      <Route path="/products" element={<Products />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />

      {/* Admin routes (flat for now) */}
      <Route path="/admin" element={<AdminRoute />}>
        <Route index element={<AdminDashboard />} />
        <Route path="create-product" element={<CreateProduct />} />
        <Route path="market-rate" element={<MarketRate />} />
      </Route>
    </Routes>
  );
}
