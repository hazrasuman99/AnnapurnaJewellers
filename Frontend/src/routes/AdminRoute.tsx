import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function AdminRoute() {
  const { isAuthenticated, role } = useAuth();

  // Not logged in
  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  // Logged in but not admin
  if (role !== "Admin") {
    return <Navigate to="/" replace />;
  }

  // ✅ THIS IS THE KEY LINE
  return <Outlet />;
}
