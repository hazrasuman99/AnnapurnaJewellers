import axios, { AxiosError } from "axios";

/**
 * The one HTTP client for the whole app.
 * Base URL is relative ("/api"): the dev server (vite.config.js) and, in production,
 * the hosting proxy forward it to the API gateway — so the app works from any device.
 * Only files in src/api may import axios (`npm run check` enforces this).
 */
const api = axios.create({ baseURL: "/api" });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      window.location.href = "/";
    }
    return Promise.reject(err);
  },
);

/** Best human-readable message from an API error (server text, problem details, or a fallback). */
export function apiErrorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  const e = err as AxiosError<unknown>;
  const data = e?.response?.data as { detail?: string; title?: string; message?: string } | string | undefined;
  if (typeof data === "string" && data.trim()) return data;
  if (data && typeof data === "object") return data.detail || data.message || data.title || fallback;
  return fallback;
}

export default api;
