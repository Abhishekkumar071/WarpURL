import axios from "axios";
import toast from "react-hot-toast";

export const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export function resolveFullShortUrl(shortCode) {
  if (!shortCode) return "";
  if (shortCode.startsWith("http://") || shortCode.startsWith("https://")) {
    return shortCode;
  }
  const cleanBase = BASE_URL.replace(/\/+$/, "");
  const cleanSlug = shortCode.replace(/^\/+/, "");
  return `${cleanBase}/${cleanSlug}`;
}

export function extractShortSlug(shortUrlOrSlug) {
  if (!shortUrlOrSlug) return "";
  return shortUrlOrSlug.split("/").pop() || "";
}

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 75000,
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
    } else if (!error.response && error.code === "ECONNABORTED") {
      error.response = {
        data: { message: "Server is waking up from sleep. Please wait a few seconds and try again." },
      };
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

/* ── URLs & Analytics ────────────────────────────────────────── */
export const urlAPI = {
  shorten: (urlOrPayload, customAlias) => {
    const payload =
      typeof urlOrPayload === "string"
        ? { originalUrl: urlOrPayload, customAlias }
        : urlOrPayload;
    return api.post("/api/urls/shorten", payload);
  },
  getMyUrls: ({ page = 0, size = 10, search = "", sort = "newest" } = {}) =>
    api.get("/api/urls/myurls", { params: { page, size, search, sort } }),
  update: (shortCode, payload) =>
    api.patch(`/api/urls/${shortCode}`, payload),
  remove: (shortCode) =>
    api.delete(`/api/urls/${shortCode}`),
  getQrCode: (shortCode, format = "svg", size = 300) =>
    api.get(`/api/urls/${shortCode}/qr`, {
      params: { format, size },
      responseType: format === "png" ? "blob" : "text",
    }),
  getAnalytics: (shortCode, startDate, endDate) =>
    api.get(`/api/urls/analytics/${shortCode}`, { params: { startDate, endDate } }),
  getAnalyticsSummary: (shortCode, params = {}) =>
    api.get(`/api/urls/analytics/${shortCode}/summary`, { params }),
  getOverviewAnalytics: (days = 30) =>
    api.get("/api/urls/analytics/overview", { params: { days } }),
  checkHealth: () =>
    api.get("/actuator/health"),
};

export default api;
