import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically attach JWT token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth services
export const registerUser = async (userData: any) => {
  const response = await API.post('/auth/register', userData);
  return response.data;
};

export const loginUser = async (credentials: any) => {
  const response = await API.post('/auth/login', credentials);
  return response.data;
};

export const getProfile = async () => {
  const response = await API.get('/auth/me');
  return response.data;
};

// Notification services
export const fetchNotifications = async (page = 1, limit = 10, type = 'All') => {
  const response = await API.get(`/notifications`, {
    params: { page, limit, notification_type: type },
  });
  return response.data;
};

export const createNotification = async (notificationData: any) => {
  const response = await API.post('/notifications', notificationData);
  return response.data;
};

export const markAsRead = async (id: string) => {
  const response = await API.patch(`/notifications/${id}/read`);
  return response.data;
};

export const deleteNotification = async (id: string) => {
  const response = await API.delete(`/notifications/${id}`);
  return response.data;
};

export default API;
