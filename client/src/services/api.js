import axios from "axios";

const configuredBaseURL = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "");
const defaultBaseURL =
  import.meta.env.MODE === "production"
    ? "https://messmate-1-b4ra.onrender.com/api"
    : "/api";
const baseURL = configuredBaseURL
  ? /\/api$/.test(configuredBaseURL)
    ? configuredBaseURL
    : `${configuredBaseURL}/api`
  : defaultBaseURL;

const api = axios.create({
  baseURL,
});

// Attach the JWT (if present) to every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("messmate_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Normalize errors to the { success, message } shape and clear expired sessions.
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const status = err.response?.status;
    const reqUrl = err.config?.url || "";
    if (status === 401 && !reqUrl.includes("/auth/login") && !reqUrl.includes("/auth/register")) {
      localStorage.removeItem("messmate_token");
      localStorage.removeItem("messmate_user");
    }
    const message = err.response?.data?.message || "Something went wrong. Please try again.";
    return Promise.reject({ success: false, message, status });
  }
);

export const authApi = {
  login: (payload) => api.post("/auth/login", payload),
  register: (payload) => api.post("/auth/register", payload),
  me: () => api.get("/auth/me"),
  logout: () => api.post("/auth/logout"),
};

export const menuApi = {
  today: () => api.get("/menu/today"),
  list: (params) => api.get("/menu", { params }),
  create: (payload) => api.post("/menu", payload),
  update: (id, payload) => api.put(`/menu/${id}`, payload),
  remove: (id) => api.delete(`/menu/${id}`),
};

export const feedbackApi = {
  submit: (payload) => api.post("/feedback", payload),
  mine: () => api.get("/feedback/my"),
  list: () => api.get("/feedback/public"),
  adminList: (params) => api.get("/admin/feedback", { params }),
  adminAnalytics: () => api.get("/admin/feedback/analytics"),
};

export const complaintsApi = {
  submit: (payload, config) => api.post("/complaints", payload, config),
  mine: () => api.get("/complaints/my"),
  adminList: (params) => api.get("/admin/complaints", { params }),
  updateStatus: (id, payload) => api.put(`/admin/complaints/${id}/status`, payload),
  adminRemove: (id) => api.delete(`/admin/complaints/${id}`),
};

export const suggestionsApi = {
  list: () => api.get("/suggestions"),
  submit: (payload, config) => api.post("/suggestions", payload, config),
  vote: (id) => api.post(`/suggestions/${id}/vote`),
  adminUpdate: (id, payload) => api.put(`/admin/suggestions/${id}`, payload),
  adminRemove: (id) => api.delete(`/admin/suggestions/${id}`),
};

export const analyticsApi = {
  summary: () => api.get("/admin/analytics"),
};

export default api;
