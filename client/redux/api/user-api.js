import { get, post, put, del } from "../axiosConfig";
import { convertPagination } from "@/lib/utils";

export const userApi = {
  getAllUsers: (params = {}) => {
    const queryParams = convertPagination(params);
    return get("/users", { params: queryParams });
  },

  getUserById: (id) => get(`/users/${id}`),

  createUser: (data) => post("/users", data),

  updateUser: (id, data) => put(`/users/${id}`, data),

  deleteUser: (id) => del(`/users/${id}`),

  getAllRoles: () => get("/roles"),
};

