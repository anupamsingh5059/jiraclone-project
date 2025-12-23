export { authApi } from "./api/auth-api";
export { userApi } from "./api/user-api";
export { projectApi } from "./api/project-api";
export { taskApi } from "./api/task-api";
export { commentApi } from "./api/comment-api";
export { uploadApi } from "./api/upload-api";

// Import for unified API object
import { authApi } from "./api/auth-api";
import { userApi } from "./api/user-api";
import { projectApi } from "./api/project-api";
import { taskApi } from "./api/task-api";

// Export unified API object for backward compatibility
export const api = {
  // Auth endpoints
  register: authApi.register,
  login: authApi.login,

  // User management endpoints
  getAllUsers: userApi.getAllUsers,
  getUserById: userApi.getUserById,
  createUser: userApi.createUser,
  updateUser: userApi.updateUser,
  deleteUser: userApi.deleteUser,
  getAllRoles: userApi.getAllRoles,

  // Project endpoints
  getAllProjects: projectApi.getAllProjects,
  getProjectById: projectApi.getProjectById,
  createProject: projectApi.createProject,

  // Task endpoints
  createTask: taskApi.createTask,
  getTasksByProject: taskApi.getTasksByProject,
  getTaskById: taskApi.getTaskById,
  updateTask: taskApi.updateTask,
  deleteTask: taskApi.deleteTask,
};

