import axios, { AxiosError } from "axios";

/**
 * The one HTTP client for the whole app.
 * Base URL is relative ("/api"): the dev server (vite.config.js) and, in production,
 * the hosting proxy forward it to the API gateway — so the app works from any device.
 * Only files in src/api may import axios (`npm run check` enforces this).
 */
// Same address as the website by default ("/api"); set VITE_API_BASE_URL when the API is hosted elsewhere,
// e.g. https://api.annapurnajewellers.com/api
const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token && !(config as { _retriedWithoutAuth?: boolean })._retriedWithoutAuth) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Fired when the saved login is rejected; AuthContext listens and clears its state. */
export const AUTH_EXPIRED_EVENT = "auth:expired";

/** Screens that only make sense when signed in; elsewhere an expired login is dropped quietly. */
const SIGNED_IN_ONLY = /^\/(account|checkout|admin)(\/|$)/;

api.interceptors.response.use(
  (res) => res,
  async (err: AxiosError) => {
    const config = err.config as (typeof err.config & { _retriedWithoutAuth?: boolean }) | undefined;
    const hadToken = !!config?.headers?.Authorization;

    if (err.response?.status === 401 && hadToken) {
      // Saved login is expired or rejected: forget it everywhere.
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("role");
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));

      if (SIGNED_IN_ONLY.test(window.location.pathname)) {
        window.location.href = "/";
        return Promise.reject(err);
      }
      // Public page (product, shop, home…): try once more as a guest so it still loads.
      if (config && !config._retriedWithoutAuth) {
        config._retriedWithoutAuth = true;
        delete config.headers.Authorization;
        return api.request(config);
      }
    }
    return Promise.reject(err);
  },
);

/** Best human-readable message from an API error (server text, problem details, or a fallback). */
export function apiErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const e = err as AxiosError<unknown>;
  const data = e?.response?.data as { error?: string; detail?: string; title?: string; message?: string } | string | undefined;
  // Short plain messages only: never show a server stack trace or HTML error page to customers
  if (typeof data === "string" && data.trim()) return data.length <= 200 && !/[<\n]|Exception/.test(data) ? data : fallback;
  if (data && typeof data === "object") return data.error || data.detail || data.message || data.title || fallback;
  return fallback;
}

export default api;
