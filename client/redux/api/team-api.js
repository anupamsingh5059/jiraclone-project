import { get, post, put, del } from "../axiosConfig";
import { convertPagination } from "@/lib/utils";

export const teamApi = {
  getAllTeams: (params = {}) => {
    const queryParams = convertPagination(params);
    return get("/teams", { params: queryParams });
  },

  getTeamById: (id) => get(`/teams/${id}`),

  createTeam: (data) => post("/teams", data),

  updateTeam: (id, data) => put(`/teams/${id}`, data),

  deleteTeam: (id) => del(`/teams/${id}`),

  addUsersToTeam: (id, userIds) => post(`/teams/${id}/users`, { userIds }),

  removeUsersFromTeam: (id, userIds) => del(`/teams/${id}/users`, { data: { userIds } }),
};

