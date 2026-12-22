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
  updateProfile: (payload) => api.put("/auth/profile", payload),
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
  detail: (id) => api.get(`/complaints/${id}`),
  adminList: (params) => api.get("/admin/complaints", { params }),
  pendingApprovals: () => api.get("/admin/complaints/pending-approvals"),
  assign: (id, staffId) => api.put(`/admin/complaints/${id}/assign`, { staffId }),
  approveResolution: (id, payload) => api.put(`/admin/complaints/${id}/approve`, payload),
  rejectResolution: (id, payload) => api.put(`/admin/complaints/${id}/reject`, payload),
  updateStatus: (id, payload) => api.put(`/admin/complaints/${id}/status`, payload),
  adminRemove: (id) => api.delete(`/admin/complaints/${id}`),
};

export const staffApi = {
  stats: () => api.get("/staff/stats"),
  complaints: (params) => api.get("/staff/complaints", { params }),
  complaintDetail: (id) => api.get(`/staff/complaints/${id}`),
  accept: (id, payload) => api.post(`/staff/complaints/${id}/accept`, payload),
  progress: (id, payload) => api.put(`/staff/complaints/${id}/progress`, payload),
  resolve: (id, payload, config) => api.post(`/staff/complaints/${id}/resolve`, payload, config),
  todayMenu: () => api.get("/staff/menu/today"),
  weeklyMenu: () => api.get("/staff/menu"),
};

export const adminStaffApi = {
  list: () => api.get("/admin/staff"),
  create: (payload) => api.post("/admin/staff", payload),
  update: (id, payload) => api.put(`/admin/staff/${id}`, payload),
  updateStatus: (id, isActive) => api.patch(`/admin/staff/${id}/status`, { isActive }),
  complaints: (id) => api.get(`/admin/staff/${id}/complaints`),
};

export const notificationsApi = {
  list: (params) => api.get("/notifications", { params }),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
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
