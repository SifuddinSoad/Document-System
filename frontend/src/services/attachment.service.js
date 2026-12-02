import api from './api';

export const attachmentService = {
  list: (docId) => api.get(`/documents/${docId}/attachments`),
  add: (docId, file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post(`/documents/${docId}/attachments`, form);
  },
  downloadUrl: (id) => api.get(`/attachments/${id}/download`),
  remove: (id) => api.delete(`/attachments/${id}`),
};
