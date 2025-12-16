import { get, post } from "../axiosConfig";
import { convertPagination } from "@/lib/utils";

export const projectApi = {
  getAllProjects: (params = {}) => {
    const queryParams = convertPagination(params);
    return get("/projects/getAllProjects", { params: queryParams });
  },

  getProjectById: (id) => get(`/projects/${id}`),

  createProject: (data) => post("/projects/createProject", data),
};

