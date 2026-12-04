import { request, upload } from './client';

export { ApiError, staticUrl } from './client';

function appendContext(formData, context = {}) {
  Object.entries(context).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      formData.append(key, value);
    }
  });
}

export const api = {
  health: () => request('/health'),

  modelInfo: () => request('/model-info'),

  predict: (file, context = {}, { onProgress, signal } = {}) => {
    const form = new FormData();
    form.append('file', file);
    appendContext(form, context);
    return upload('/predict', form, { onProgress, signal });
  },

  predictBatch: (files, context = {}, { onProgress, signal } = {}) => {
    const form = new FormData();
    files.forEach((file) => form.append('files', file));
    appendContext(form, context);
    return upload('/predict/batch', form, { onProgress, signal });
  },

  diseases: () => request('/diseases'),

  disease: (id) => request(`/diseases/${encodeURIComponent(id)}`),

  history: (params = {}) => request('/history', { params }),

  historyItem: (id) => request(`/history/${encodeURIComponent(id)}`),

  deleteHistory: (id) => request(`/history/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  bulkDeleteHistory: (ids) =>
    request('/history/bulk-delete', { method: 'POST', body: { ids } }),

  analytics: () => request('/analytics'),

  chat: (payload) => request('/chat', { method: 'POST', body: payload }),

  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password } }),

  register: (payload) => request('/auth/register', { method: 'POST', body: payload }),

  me: () => request('/auth/me'),

  adminStats: () => request('/admin/stats'),

  // Browser-navigable endpoints (downloads / reports).
  historyExportUrl: (params = {}, format = 'csv') => {
    const url = new URL(
      `${(import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '')}/history/export`,
    );
    url.searchParams.set('format', format);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
    return url.toString();
  },

  reportUrl: (scanId) =>
    `${(import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '')}/report/${encodeURIComponent(scanId)}`,

  analyticsExportUrl: (format = 'csv') => {
    const url = new URL(
      `${(import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '')}/analytics/export`,
    );
    url.searchParams.set('format', format);
    return url.toString();
  },
};

export function getApiBase() {
  return (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').replace(/\/$/, '');
}
