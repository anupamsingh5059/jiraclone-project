import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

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
    
    // Log requests in development mode
    if (process.env.NODE_ENV === "development") {
      console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`, {
        params: config.params,
        data: config.data,
      });
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Handle errors globally
axiosInstance.interceptors.response.use(
  (response) => {
    // Log responses in development mode
    if (process.env.NODE_ENV === "development") {
      console.log(`[API Response] ${response.config.method?.toUpperCase()} ${response.config.url}`, {
        status: response.status,
        data: response.data,
      });
    }
    
    // Return data directly (axios wraps response in data property)
    return response.data;
  },
  (error) => {
    // Log errors in development mode
    if (process.env.NODE_ENV === "development") {
      const errorInfo = {
        status: error.response?.status,
        message: error.message,
        url: error.config?.url,
        method: error.config?.method?.toUpperCase(),
      };
      
      // Only add data if it exists and is not empty
      if (error.response?.data && Object.keys(error.response.data).length > 0) {
        errorInfo.data = error.response.data;
      }
      
      console.error(`[API Error] ${errorInfo.method} ${errorInfo.url}`, errorInfo);
    }
    
    // Handle different types of errors
    if (error.response) {
      // Server responded with error status
      const status = error.response.status;
      const message =
        error.response.data?.message ||
        error.response.data?.error ||
        error.message ||
        "Request failed";
      
      // Handle specific status codes
      if (status === 401) {
        // Unauthorized - clear token and redirect to login
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        if (globalThis.window !== undefined) {
          globalThis.window.location.href = "/login";
        }
      }
      
      const apiError = new Error(message);
      apiError.status = status;
      apiError.data = error.response.data;
      throw apiError;
    } else if (error.request) {
      // Request was made but no response received (network error, CORS, etc.)
      throw new Error(
        "Network error: Unable to connect to server. Please check if the server is running."
      );
    } else if (error.code === "ECONNABORTED") {
      // Timeout error
      throw new Error("Request timeout: The server took too long to respond.");
    } else {
      // Something else happened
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

