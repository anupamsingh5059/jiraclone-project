const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const api = {
  async request(endpoint, options = {}) {
    const url = `${API_URL}${endpoint}`;
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };
    // Add token to headers if available
      const token = localStorage.getItem("token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }

    try {
      const response = await fetch(url, config);
      // Handle non-JSON responses
      let data;
      const contentType = response.headers.get("content-type");
      if (contentType?.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(text || "Request failed");
      }

      if (!response.ok) {
        throw new Error(data.message || data.error || "Request failed");
      }

      return data;
    } catch (error) {
      // Enhanced error handling for CORS and network errors
      if (error.name === "TypeError" && error.message.includes("fetch")) {
        throw new Error("Network error: Unable to connect to server. Please check if the server is running.");
      }
      throw error;
    }
  },

  // Auth endpoints
  register: (data) =>
    api.request("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  login: (data) =>
    api.request("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // User management endpoints
  getAllUsers: (params = {}) => {
    const queryParams = new URLSearchParams(params).toString();
    return api.request(`/users?${queryParams}`);
  },

  getUserById: (id) => api.request(`/users/${id}`),

  createUser: (data) =>
    api.request("/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateUser: (id, data) =>
    api.request(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteUser: (id) =>
    api.request(`/users/${id}`, {
      method: "DELETE",
    }),

  getAllRoles: () => api.request("/roles"),
};

