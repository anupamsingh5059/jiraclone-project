import { post, get } from "../axiosConfig";

export const authApi = {
  register: (data) => post("/auth/register", data),
  login: (data) => post("/auth/login", data),
  getCurrentUser: () => get("/auth/me"),
  changePassword: (data) => post("/auth/change-password", data),
};

