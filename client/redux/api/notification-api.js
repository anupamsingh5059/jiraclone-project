import { get, post } from "../axiosConfig";

export const notificationApi = {
  getNotifications: (params = {}) => {
    const queryParams = new URLSearchParams();
    if (params.limit) queryParams.append('limit', params.limit);
    if (params.offset) queryParams.append('offset', params.offset);
    if (params.unread !== undefined) queryParams.append('unread', params.unread);
    const queryString = queryParams.toString();
    return get(`/notifications${queryString ? `?${queryString}` : ''}`);
  },

  markAsRead: (id) => post(`/notifications/${id}/read`),
};

