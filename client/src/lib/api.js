import axios from 'axios';
import { demoMode, demoResponse } from './demo';

function demoAdapter(config) {
  const response = (data, status) => ({
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Forbidden',
    headers: {},
    config,
    request: null,
  });

  if (config.method !== 'get' || config.responseType === 'blob') {
    const denied = response({ message: 'This public demo is read-only; changes are not saved.' }, 403);
    return Promise.reject(new axios.AxiosError(denied.data.message, 'ERR_BAD_REQUEST', config, null, denied));
  }

  const url = new URL(config.url, window.location.origin);
  if (config.baseURL) {
    const basePath = new URL(config.baseURL, window.location.origin).pathname.replace(/\/$/, '');
    if (basePath && url.pathname !== basePath && !url.pathname.startsWith(`${basePath}/`)) {
      url.pathname = `${basePath}${url.pathname}`;
    }
  }

  return Promise.resolve(response(demoResponse(url.pathname), 200));
}

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  ...(demoMode ? { adapter: demoAdapter } : {}),
});

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem('ph_token');
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem('ph_token') && !err.config.url.includes('/auth/login')) {
      localStorage.removeItem('ph_token');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';

/** Download a file from an authenticated endpoint. */
export async function download(url, filename) {
  const res = await api.get(url, { responseType: 'blob' });
  const href = URL.createObjectURL(res.data);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}
