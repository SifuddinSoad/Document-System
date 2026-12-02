const Y = require('yjs');
const versionRepo = require('../repositories/version.repo');
const documentRepo = require('../repositories/document.repo');
const tabRepo = require('../repositories/tab.repo');
const tabService = require('./tab.service');
const hub = require('../collab/hub');
const { NotFoundError, BadRequestError } = require('../errors');

const AUTO_INTERVAL_MS = 10 * 60 * 1000;

const toVersion = (v) => ({ id: v.id, name: v.name, author: v.author, createdAt: v.created_at });

exports.list = async (documentId) => (await versionRepo.listForDocument(documentId)).map(toVersion);

// Current Yjs state: from the live document when someone is connected, else from the DB.
const currentState = async (documentId) => {
  const live = hub.get()?.documents.get(documentId);
  if (live) return Buffer.from(Y.encodeStateAsUpdate(live)).toString('base64');
  const doc = await documentRepo.findState(documentId);
  return doc?.ydoc || Buffer.from(Y.encodeStateAsUpdate(new Y.Doc())).toString('base64');
};

exports.create = async (documentId, userId, { name } = {}, ydoc) => {
  const row = await versionRepo.create({
    document_id: documentId,
    author_id: userId || null,
    name: name || null,
    ydoc: ydoc || (await currentState(documentId)),
    snapshot: await tabService.snapshot(documentId),
  });
  hub.notify(documentId, { type: 'versions' });
  return toVersion(row);
};

// Called after each store: keep one automatic version per 10 minutes of activity.
exports.autoSnapshot = async (documentId, userId, ydoc) => {
  const last = await versionRepo.latest(documentId);
  if (last && Date.now() - new Date(last.created_at).getTime() < AUTO_INTERVAL_MS) return;
  await exports.create(documentId, userId, {}, ydoc);
};

const findInDocument = async (documentId, versionId) => {
  const v = await versionRepo.findById(versionId);
  if (!v || v.document_id !== documentId) throw new NotFoundError('Version not found');
  return v;
};

exports.get = async (documentId, versionId) => {
  const v = await findInDocument(documentId, versionId);
  return { ...toVersion(v), tabs: v.snapshot };
};

exports.rename = async (documentId, versionId, name) => {
  await findInDocument(documentId, versionId);
  const v = await versionRepo.rename(versionId, name || null);
  hub.notify(documentId, { type: 'versions' });
  return toVersion(v);
};

// Restore: save the current state as a version, then copy each tab's Yjs content from the snapshot
// into the live document (everyone connected sees it immediately).
exports.restore = async (documentId, userId, versionId) => {
  const v = await findInDocument(documentId, versionId);
  const hocuspocus = hub.get();
  if (!hocuspocus) throw new BadRequestError('Realtime server is not running');
  await exports.create(documentId, userId, { name: 'Before restore' });

  const old = new Y.Doc();
  Y.applyUpdate(old, Buffer.from(v.ydoc, 'base64'));
  const tabs = v.snapshot || [];

  // Re-create tabs that were deleted since, so their content has a home.
  if (tabs.length) {
    await tabRepo.upsertMany(
      tabs.map((t) => ({ id: t.id, document_id: documentId, title: t.title, position: t.position ?? 0, content_html: t.html || '' }))
    );
  }

  const conn = await hocuspocus.openDirectConnection(documentId, { user: { id: userId }, role: 'editor' });
  try {
    await conn.transact((doc) => {
      tabs.forEach((t) => {
        const from = old.getXmlFragment(`tab-${t.id}`);
        const to = doc.getXmlFragment(`tab-${t.id}`);
        if (to.length) to.delete(0, to.length);
        const nodes = from.toArray().map((n) => n.clone());
        if (nodes.length) to.insert(0, nodes);
      });
    });
  } finally {
    await conn.disconnect();
  }
  hub.notify(documentId, { type: 'tabs' });
  hub.notify(documentId, { type: 'versions' });
};
