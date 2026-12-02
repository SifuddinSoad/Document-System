import axios from 'axios';
import { API_BASE_URL } from '../constants/config';
import { tokenStorage } from '../utils/storage';

const api = axios.create({ baseURL: API_BASE_URL });

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Unwrap the ApiResponse envelope; normalize errors to { status, message, errors }.
api.interceptors.response.use(
  (res) => (res.config.responseType === 'blob' ? res.data : res.data.data),
  (err) => {
    const status = err.response?.status || 0;
    let body = err.response?.data || {};
    if (body instanceof Blob) body = {}; // error bodies of blob requests are not parsed
    if (status === 401 && tokenStorage.get()) onUnauthorized();
    return Promise.reject({
      status,
      message: body.message || (status ? 'Something went wrong' : 'Cannot reach the server'),
      errors: body.errors || [],
    });
  }
);

export default api;
