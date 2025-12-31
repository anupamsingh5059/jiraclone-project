import axios from "axios";

// Build API URL with a safe fallback:
// - Use NEXT_PUBLIC_API_URL if provided
// - Otherwise fallback to localhost
const API_BASE = process.env.NEXT_PUBLIC_API_URL
  ? process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "")
  : "http://localhost:3013";

// Add /api to match backend routes
const API_URL = `${API_BASE}/api`;

// Log API URL only in development
if (process.env.NODE_ENV === "development" && API_URL) {
  console.log("[API Config] Base URL:", API_URL);
}

// Create axios instance with base configuration
const axiosInstance = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - Add token to headers if available
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Don't set Content-Type for FormData - let browser set it with boundary
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - Handle errors globally
axiosInstance.interceptors.response.use(
  (response) => {
    if (process.env.NODE_ENV === "development") {
      console.log(`[API Response] ${response.config.method?.toUpperCase()} ${response.config.url}`, {
        status: response.status,
        data: response.data,
      });
    }
    return response.data;
  },
  (error) => {
    if (process.env.NODE_ENV === "development") {
      const errorInfo = {
        status: error.response?.status,
        message: error.message,
        url: error.config?.url,
        method: error.config?.method?.toUpperCase(),
        data: error.response?.data ?? null,
        stack: error.stack,
      };
      console.error(`[API Error] ${errorInfo.method || ""} ${errorInfo.url || ""}`, JSON.stringify(errorInfo, null, 2));
    }

    if (error.response) {
      const status = error.response.status;
      const message =
        error.response.data?.message ||
        error.response.data?.error ||
        error.message ||
        "Request failed";

      if (status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      }

      const apiError = new Error(message);
      apiError.status = status;
      apiError.data = error.response.data;
      throw apiError;
    } else if (error.request) {
      throw new Error(
        "Network error: Unable to connect to server. Make sure backend is running."
      );
    } else if (error.code === "ECONNABORTED") {
      throw new Error("Request timeout: The server took too long to respond.");
    } else {
      throw error;
    }
  }
);

export const get = (url, config = {}) => axiosInstance.get(url, config);
export const post = (url, data, config = {}) => axiosInstance.post(url, data, config);
export const put = (url, data, config = {}) => axiosInstance.put(url, data, config);
export const patch = (url, data, config = {}) => axiosInstance.patch(url, data, config);
export const del = (url, config = {}) => axiosInstance.delete(url, config);

export default axiosInstance;
