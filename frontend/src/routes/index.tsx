import { Routes, Route } from "react-router-dom";

import Home from "../pages/Home";
import About from "../pages/About";
import VerifyEmail from "../pages/VerifyEmail";

// ===== Customer Account =====
import AccountLayout from "../account/layout/AccountLayout";
import AccountDashboard from "../account/pages/AccountDashboard";
import Orders from "../account/pages/Orders";
import OrderDetails from "../account/pages/OrderDetails";
import Addresses from "../account/pages/Addresses";
import FamilyProfiles from "../account/pages/FamilyProfiles";
import Payments from "../account/pages/Payments";
import Settings from "../account/pages/Settings";
import Wishlist from "../account/pages/Wishlist";
import WriteReview from "../account/pages/WriteReview";
import GoldScheme from "../account/pages/GoldScheme";
import GoldSchemeDetail from "../account/pages/GoldSchemeDetail";
import CustomOrders from "../account/pages/CustomOrders";
import CustomOrder from "../account/pages/CustomOrder";
import ReturnRequest from "../account/pages/ReturnRequest";

// ===== Admin =====
import AdminRoute from "./AdminRoute";
import CreateProduct from "../pages/admin/CreateProduct";
import AdminDashboard from "../pages/admin/AdminDashboard";
import MarketRate from "../pages/admin/MarketRate";
import AdminSettings from "../pages/admin/AdminSettings";
import AdminOrders from "../pages/admin/AdminOrders";
import AdminPayments from "../pages/admin/AdminPayments";
import AdminOrderDetails from "../pages/admin/AdminOrderDetails";

// ===== Products =====
import Products from "../pages/Products";
import ProductDetails from "../pages/ProductDetails";

// ===== Cart & Checkout =====
import Cart from "../cart/pages/Cart";
import Checkout from "../checkout/pages/Checkout";
import CheckoutSuccess from "../checkout/pages/CheckoutSuccess";
import CheckoutFailure from "../checkout/pages/CheckoutFailure";

export default function AppRoutes() {
  return (
    <Routes>
      {/* ================= Public ================= */}
      <Route path="/" element={<Home />} />
      <Route path="/about" element={<About />} />
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* ================= Products ================= */}
      <Route path="/products" element={<Products />} />
      <Route path="/products/:productId" element={<ProductDetails />} />

      {/* ================= Cart & Checkout ================= */}
      <Route path="/cart" element={<Cart />} />
      <Route path="/checkout" element={<Checkout />} />
      <Route path="/checkout/success" element={<CheckoutSuccess />} />
      <Route path="/checkout/failure" element={<CheckoutFailure />} />

      {/* ================= Product Reviews (outside /account) ================= */}
      <Route path="/products/:productId/write-review" element={<WriteReview />} />

      {/* ================= Customer Account ================= */}
      <Route path="/account" element={<AccountLayout />}>
        <Route index element={<AccountDashboard />} />

        {/* Orders + Returns */}
        <Route path="orders" element={<Orders />} />
        <Route path="orders/:orderId" element={<OrderDetails />} />
        <Route path="orders/:orderId/return" element={<ReturnRequest />} />

        {/* Profile */}
        <Route path="addresses" element={<Addresses />} />
        <Route path="family" element={<FamilyProfiles />} />
        <Route path="payments" element={<Payments />} />
        <Route path="settings" element={<Settings />} />

        {/* Wishlist */}
        <Route path="wishlist" element={<Wishlist />} />

        {/* Reviews — write from account (also accessible via /products/:id/write-review) */}
        <Route path="reviews/write/:productId" element={<WriteReview />} />

        {/* Gold Savings Scheme */}
        <Route path="gold-scheme" element={<GoldScheme />} />
        <Route path="gold-scheme/:schemeId" element={<GoldSchemeDetail />} />

        {/* Custom Orders */}
        <Route path="custom-orders" element={<CustomOrders />} />
        <Route path="custom-orders/new" element={<CustomOrder />} />
      </Route>

      {/* ================= Admin ================= */}
      <Route path="/admin" element={<AdminRoute />}>
        <Route index element={<AdminDashboard />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="orders/:orderId" element={<AdminOrderDetails />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="create-product" element={<CreateProduct />} />
        <Route path="market-rate" element={<MarketRate />} />
      </Route>
    </Routes>
  );
}
