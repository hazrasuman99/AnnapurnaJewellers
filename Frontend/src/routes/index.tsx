import { Routes, Route, Navigate } from "react-router-dom";

import Home from "../pages/Home";
import About from "../pages/About";
import Contact from "../pages/Contact";
import VerifyEmail from "../pages/VerifyEmail";
import ResetPassword from "../pages/ResetPassword";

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
import CustomOrderDetail from "../account/pages/CustomOrderDetail";
import ReturnRequest from "../account/pages/ReturnRequest";

// ===== Admin =====
import AdminRoute from "./AdminRoute";
import AdminLayout from "../admin/layout/AdminLayout";
import CreateProduct from "../pages/admin/CreateProduct";
import AdminDashboard from "../pages/admin/AdminDashboard";
import AdminPayments from "../pages/admin/AdminPayments";
// New admin pages
import AdminProducts from "../admin/pages/AdminProducts";
import PolicyPage from "../pages/PolicyPage";
import AdminProductEdit from "../admin/pages/AdminProductEdit";
import AdminOrderList from "../admin/pages/AdminOrderList";
import AdminOrderView from "../admin/pages/AdminOrderView";
import AdminPricing from "../admin/pages/AdminPricing";
import AdminRateCentre from "../admin/pages/AdminRateCentre";
import AdminReviews from "../admin/pages/AdminReviews";
import AdminGoldSchemes from "../admin/pages/AdminGoldSchemes";
import AdminGoldSchemeDetail from "../admin/pages/AdminGoldSchemeDetail";
import AdminCoupons from "../admin/pages/AdminCoupons";
import AdminAnalytics from "../admin/pages/AdminAnalytics";
import AdminNotifications from "../admin/pages/AdminNotifications";
import AdminCustomOrders from "../admin/pages/AdminCustomOrders";
import AdminCustomOrderDetail from "../admin/pages/AdminCustomOrderDetail";

// ===== Products =====
import Products from "../pages/Products";
import UiCatalogue from "../pages/dev/UiCatalogue";
import SearchPage from "../pages/Search";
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
      <Route path="/search" element={<SearchPage />} />
      {/* Development only: UI kit catalogue */}
      {import.meta.env.DEV && <Route path="/dev/ui" element={<UiCatalogue />} />}
      <Route path="/privacy" element={<PolicyPage kind="privacy" />} />
      <Route path="/terms" element={<PolicyPage kind="terms" />} />
      <Route path="/refund" element={<PolicyPage kind="refund" />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* ================= Products ================= */}
      <Route path="/products" element={<Products />} />
      <Route path="/products/:productId" element={<ProductDetails />} />

      {/* ================= Cart & Checkout ================= */}
      <Route path="/cart" element={<Cart />} />
      <Route path="/wishlist" element={<Wishlist />} />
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

        {/* Wishlist lives at /wishlist (guests have one too) */}
        <Route path="wishlist" element={<Navigate to="/wishlist" replace />} />

        {/* Reviews — write from account (also accessible via /products/:id/write-review) */}
        <Route path="reviews/write/:productId" element={<WriteReview />} />

        {/* Gold Savings Scheme */}
        <Route path="gold-scheme" element={<GoldScheme />} />
        <Route path="gold-scheme/:schemeId" element={<GoldSchemeDetail />} />

        {/* Custom Orders */}
        <Route path="custom-orders" element={<CustomOrders />} />
        <Route path="custom-orders/new" element={<CustomOrder />} />
        <Route path="custom-orders/:id" element={<CustomOrderDetail />} />
      </Route>

      {/* ================= Admin ================= */}
      <Route path="/admin" element={<AdminRoute />}>
        <Route element={<AdminLayout />}>
          {/* Overview */}
          <Route index element={<AdminDashboard />} />
          <Route path="analytics" element={<AdminAnalytics />} />

          {/* Catalogue */}
          <Route path="products" element={<AdminProducts />} />
          <Route path="products/:productId" element={<AdminProductEdit />} />
          <Route path="create-product" element={<CreateProduct />} />
          <Route path="rates" element={<AdminRateCentre />} />
          {/* Old 24K-only page — superseded by the Rate Centre */}
          <Route path="market-rate" element={<Navigate to="/admin/rates" replace />} />
          <Route path="pricing" element={<AdminPricing />} />

          {/* Commerce */}
          <Route path="orders" element={<AdminOrderList />} />
          <Route path="orders/:orderId" element={<AdminOrderView />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="coupons" element={<AdminCoupons />} />

          {/* Customers */}
          <Route path="gold-schemes" element={<AdminGoldSchemes />} />
          <Route path="gold-schemes/:schemeId" element={<AdminGoldSchemeDetail />} />
          <Route path="custom-orders" element={<AdminCustomOrders />} />
          <Route path="custom-orders/:orderId" element={<AdminCustomOrderDetail />} />
          <Route path="reviews" element={<AdminReviews />} />

          {/* Communications */}
          <Route path="notifications" element={<AdminNotifications />} />

          {/* System */}
          <Route path="settings" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
