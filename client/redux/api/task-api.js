import { get, post, put, del } from "../axiosConfig";

export const taskApi = {
  createTask: (data) => {
    // If data is FormData, send without Content-Type header
    // Browser will set it automatically with boundary
    if (data instanceof FormData) {
      return post("/tasks/createTask", data);
    }
    // Otherwise send as JSON
    return post("/tasks/createTask", data);
  },

  getTasksByProject: (projectId) => get(`/tasks/project/${projectId}`),

  getTaskById: (id) => get(`/tasks/${id}`),

  updateTask: (id, data) => put(`/tasks/${id}`, data),

  deleteTask: (id) => del(`/tasks/${id}`),
};

