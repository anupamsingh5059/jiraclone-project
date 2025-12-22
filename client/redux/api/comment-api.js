import { get, post, put, del } from "../axiosConfig";

export const commentApi = {
  createComment: (data) => {
    // If data is FormData, send without Content-Type header
    if (data instanceof FormData) {
      return post("/comments", data);
    }
    return post("/comments", data);
  },

  getCommentsByTask: (taskId) => get(`/tasks/${taskId}/comments`),

  updateComment: (commentId, data) => {
    // If data is FormData, send without Content-Type header
    if (data instanceof FormData) {
      return put(`/comments/${commentId}`, data);
    }
    return put(`/comments/${commentId}`, data);
  },

  deleteComment: (commentId) => del(`/comments/${commentId}`),

  toggleLikeComment: (commentId) => post(`/comments/${commentId}/like`),
};

