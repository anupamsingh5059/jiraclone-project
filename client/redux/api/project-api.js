import { get, post, put, del } from "../axiosConfig";
import { convertPagination } from "@/lib/utils";

export const projectApi = {
  getAllProjects: (params = {}) => {
    const queryParams = convertPagination(params);
    return get("/projects/getAllProjects", { params: queryParams });
  },

  getProjectById: (id) => get(`/projects/${id}`),

  createProject: (data) => post("/projects/createProject", data),

  getProjectStatuses: (projectId) => get(`/projects/${projectId}/statuses`),

  addCustomStatus: (projectId, statusData) => post(`/projects/${projectId}/statuses`, statusData),

  updateCustomStatus: (projectId, statusId, statusData) => put(`/projects/${projectId}/statuses/${statusId}`, statusData),

  deleteCustomStatus: (projectId, statusId) => del(`/projects/${projectId}/statuses/${statusId}`),

  moveStatus: (projectId, statusId, direction) => post(`/projects/${projectId}/statuses/${statusId}/move`, { direction }),

  addProjectMembers: (projectId, userIds) => post(`/projects/${projectId}/members`, { userIds }),
};

