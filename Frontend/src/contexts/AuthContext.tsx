import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import api from "../utils/axios";
import { AUTH_EXPIRED_EVENT } from "../api/client";

export type UserRole = "Admin" | "Customer";

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
}

interface AuthContextType {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token"),
  );
  const [user, setUser] = useState<AuthUser | null>(
    localStorage.getItem("user")
      ? JSON.parse(localStorage.getItem("user") as string)
      : null,
  );
  const [isLoading, setIsLoading] = useState(true);

  /* ---------------- LOGIN ---------------- */

  const login = (token: string, user: AuthUser) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    setToken(token);
    setUser(user);
  };

  /* ---------------- LOGOUT ---------------- */

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  };

  /* Saved login rejected by the server (api/client.ts) → sign out in the UI too */
  useEffect(() => {
    const onExpired = () => { setToken(null); setUser(null); };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  /* ---------------- RESTORE SESSION ---------------- */

  useEffect(() => {
    const restore = async () => {
      const storedToken = localStorage.getItem("token");
      if (!storedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const res = await api.get("/auth/me");
        const restoredUser: AuthUser = {
          id: res.data.userId ?? res.data.id,
          name: res.data.name,
          role: res.data.role as UserRole,
        };

        setUser(restoredUser);
        setToken(storedToken);
        localStorage.setItem("user", JSON.stringify(restoredUser));
      } catch {
        logout();
      } finally {
        setIsLoading(false);
      }
    };

    restore();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: !!token,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

/* ---------------- HOOK ---------------- */

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};
