import axios from "axios";
import toast from "react-hot-toast";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 30000,
});

/* ── Request: attach JWT (skip public auth routes) ─────────────── */
api.interceptors.request.use(
  (config) => {
    const isPublicAuth = config.url?.includes("/api/auth/public/");
    const token = localStorage.getItem("warpurl_token");
    if (token && !isPublicAuth) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/* ── Response: handle 401 & 429 ──────────────────────────────── */
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || "";
    const isAuthCall = requestUrl.includes("/api/auth/");

    if (status === 401 && !isAuthCall) {
      localStorage.removeItem("warpurl_token");
      localStorage.removeItem("warpurl_user");
      if (window.location.pathname !== "/auth") {
        window.location.href = "/auth";
      }
    } else if (status === 429) {
      const retryAfter =
        error.response.headers?.["retry-after"] ||
        error.response.data?.retryAfterSeconds ||
        60;
      const baseMsg = error.response.data?.message || "Rate limit exceeded.";
      const rateLimitMsg = `${baseMsg} Try again in ${retryAfter}s.`;
      error.isRateLimited = true;
      error.retryAfterSeconds = Number(retryAfter);
      error.response.data = {
        ...(error.response.data || {}),
        message: rateLimitMsg,
      };
      toast.error(rateLimitMsg, {
        id: "warp-rate-limit",
        icon: "⏳",
        duration: 5000,
      });
    } else if (!error.response && error.code === "ERR_NETWORK") {
      error.response = {
        data: { message: `Cannot reach server at ${BASE_URL}. Please ensure backend is running.` },
      };
    }
    return Promise.reject(error);
  }
);

/* ── Auth ────────────────────────────────────────────────────── */
export const authAPI = {
  register:  (data) => api.post("/api/auth/public/register", data),
  login:     (data) => api.post("/api/auth/public/login", data),
  demoLogin: ()     => api.post("/api/auth/public/demo-login"),
};

/* ── URLs ────────────────────────────────────────────────────── */
export const urlAPI = {
  shorten:      (originalUrl, customAlias) =>
    api.post("/api/urls/shorten", { originalUrl, customAlias }),
  getMyUrls:    ({ page = 0, size = 10, search = "", sort = "newest" } = {}) =>
    api.get("/api/urls/myurls", { params: { page, size, search, sort } }),
  getAnalytics: (shortCode, startDate, endDate) =>
    api.get(`/api/urls/analytics/${shortCode}`, { params: { startDate, endDate } }),
};

export default api;
