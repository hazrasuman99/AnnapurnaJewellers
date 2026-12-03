import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function AdminRoute() {
  const { isAuthenticated, user, isLoading } = useAuth();

  // Wait until auth is restored
  if (isLoading) {
    return null; // or a spinner later
  }

  // Not logged in
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Logged in but not admin
  if (user?.role !== "Admin") {
    return <Navigate to="/" replace />;
  }

  // Authorized admin → render nested routes
  return <Outlet />;
}
