import api from './api';

export const shareService = {
  list: (docId) => api.get(`/documents/${docId}/shares`),
  grant: (docId, payload) => api.post(`/documents/${docId}/shares`, payload),
  updateRole: (docId, userId, role) => api.patch(`/documents/${docId}/shares/${userId}`, { role }),
  revoke: (docId, userId) => api.delete(`/documents/${docId}/shares/${userId}`),
  setLinkAccess: (docId, access) => api.patch(`/documents/${docId}/link`, { access }),
  setSettings: (docId, settings) => api.patch(`/documents/${docId}/settings`, settings),
  transfer: (docId, userId) => api.post(`/documents/${docId}/transfer`, { userId }),
};
