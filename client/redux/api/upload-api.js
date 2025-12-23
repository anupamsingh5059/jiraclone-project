import { post } from "../axiosConfig";

export const uploadApi = {
  uploadFile: (file) => {
    const formData = new FormData();
    formData.append("upload", file);
    return post("/upload", formData);
  },

  uploadFiles: (files) => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("upload", file);
    });
    return post("/upload", formData);
  },
};

