// Shared handle to the Hocuspocus instance so REST services can notify live clients
// (stateless "refresh" messages) and edit live Yjs documents (version restore).
let instance = null;

exports.set = (hocuspocus) => { instance = hocuspocus; };
exports.get = () => instance;

// Tell every client connected to a document that something changed: { type: 'tabs' | 'comments' | 'versions' | 'access' }.
exports.notify = (documentId, payload) => {
  const doc = instance?.documents.get(documentId);
  if (doc) doc.broadcastStateless(JSON.stringify(payload));
};
