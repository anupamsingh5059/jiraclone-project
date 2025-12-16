import { get, post, put, patch, del } from "../axiosConfig";

export const taskApi = {
  createTask: (data) => post("/tasks/createTask", data),

  getTasksByProject: (projectId) => get(`/tasks/project/${projectId}`),

  getTaskById: (id) => get(`/tasks/${id}`),

  updateTask: (id, data) => put(`/tasks/${id}`, data),

  patchTask: (id, data) => patch(`/tasks/${id}`, data),

  deleteTask: (id) => del(`/tasks/${id}`),
};

