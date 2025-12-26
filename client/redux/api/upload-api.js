import { post } from "../axiosConfig";

export const uploadApi = {
  uploadFile: (file, projectId) => {
    const formData = new FormData();
    formData.append("upload", file);
    if (projectId) {
      formData.append("projectId", projectId);
    }
    return post("/upload", formData);
  },
};


