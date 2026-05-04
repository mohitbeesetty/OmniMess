import axios from 'axios';

// Direct URL - works regardless of whether you use Vite or CRA
const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

// Attach JWT token to every request
API.interceptors.request.use(config => {
  const token = localStorage.getItem('omnimess_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Global 401 handler
API.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      if (err.config.url.includes('/auth/login') || err.config.url.includes('/auth/register')) {
        return Promise.reject(err);
      }
      localStorage.removeItem('omnimess_token');
      localStorage.removeItem('omnimess_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export default API;
