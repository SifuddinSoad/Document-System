import api from './api';

// Tabs, comments and version history of a document.
export const tabService = {
  list: (docId) => api.get(`/documents/${docId}/tabs`),
  create: (docId, title) => api.post(`/documents/${docId}/tabs`, title ? { title } : {}),
  update: (docId, tabId, patch) => api.patch(`/documents/${docId}/tabs/${tabId}`, patch),
  reorder: (docId, ids) => api.put(`/documents/${docId}/tabs/order`, { ids }),
  remove: (docId, tabId) => api.delete(`/documents/${docId}/tabs/${tabId}`),
};

export const commentService = {
  list: (docId) => api.get(`/documents/${docId}/comments`),
  create: (docId, payload) => api.post(`/documents/${docId}/comments`, payload),
  update: (docId, id, patch) => api.patch(`/documents/${docId}/comments/${id}`, patch),
  remove: (docId, id) => api.delete(`/documents/${docId}/comments/${id}`),
};

export const versionService = {
  list: (docId) => api.get(`/documents/${docId}/versions`),
  get: (docId, id) => api.get(`/documents/${docId}/versions/${id}`),
  create: (docId, name) => api.post(`/documents/${docId}/versions`, { name }),
  rename: (docId, id, name) => api.patch(`/documents/${docId}/versions/${id}`, { name }),
  restore: (docId, id) => api.post(`/documents/${docId}/versions/${id}/restore`),
};

// Inline page images: uploaded to storage, the page keeps only the URL.
export const imageService = {
  upload: (docId, file) => {
    const form = new FormData();
    form.append('file', file);
    return api.post(`/documents/${docId}/images`, form);
  },
};

// Link sharing: while a document opened via ?key= is on screen, every API call carries the key.
export const setDocKey = (key) => {
  if (key) api.defaults.headers.common['X-Doc-Key'] = key;
  else delete api.defaults.headers.common['X-Doc-Key'];
};
