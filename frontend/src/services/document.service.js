import api from './api';

const upload = (url, file, params) => {
  const form = new FormData();
  form.append('file', file);
  return api.post(url, form, { params });
};

export const documentService = {
  list: (params) => api.get('/documents', { params }),
  get: (id) => api.get(`/documents/${id}`),
  create: (payload = {}) => api.post('/documents', payload),
  update: (id, payload) => api.patch(`/documents/${id}`, payload),
  remove: (id) => api.delete(`/documents/${id}`),
  importAsNew: (file) => upload('/documents/import', file),
  exportDocx: (id, tab) => api.get(`/documents/${id}/export`, { params: { format: 'docx', ...(tab && { tab }) }, responseType: 'blob' }),
  importInto: (id, file, mode = 'preview') => upload(`/documents/${id}/import`, file, { mode }),
};
