import axios from 'axios';
import { emitSessionExpired } from '@/lib/auth-events';

const AUTH_API_URL = import.meta.env.VITE_AUTH_API_URL || 'http://localhost:3001';

let isRefreshing = false;
let pendingOperations: Array<(token: string) => void> = [];

function resolvePendingOperations(token: string) {
  for (const resolve of pendingOperations) resolve(token);
  pendingOperations = [];
}

function rejectPendingOperations() {
  pendingOperations = [];
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post(`${AUTH_API_URL}/auth/refresh`, { refreshToken });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

const authApi = axios.create({
  baseURL: AUTH_API_URL,
  withCredentials: false,
});

authApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

authApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/logout');

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      originalRequest._retry = true;

      const storedRefreshToken = localStorage.getItem('refreshToken');
      if (!storedRefreshToken) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        emitSessionExpired();
        return Promise.reject(error);
      }

      if (!isRefreshing) {
        isRefreshing = true;
        const newToken = await refreshAccessToken();
        isRefreshing = false;

        if (newToken) {
          resolvePendingOperations(newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return authApi(originalRequest);
        } else {
          rejectPendingOperations();
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
          emitSessionExpired();
          return Promise.reject(error);
        }
      }

      return new Promise((resolve) => {
        pendingOperations.push((token: string) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          resolve(authApi(originalRequest));
        });
      });
    }

    return Promise.reject(error);
  },
);

export default authApi;
