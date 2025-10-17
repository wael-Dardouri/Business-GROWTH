import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_BASE_URL || '').trim() || 'http://localhost:5000/api/v1';

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bg_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const payload = response.data;
    if (payload && typeof payload === 'object') {
      return payload.data !== undefined ? payload.data : payload;
    }
    return payload;
  },
  (error) => {
    const { response } = error;
    if (response?.data?.message) {
      error.message = response.data.message;
    }
    if (response?.status === 401) {
      localStorage.removeItem('bg_token');
      localStorage.removeItem('bg_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
