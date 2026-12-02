const tabRepo = require('../repositories/tab.repo');
const sanitize = require('./sanitize.service');
const hub = require('../collab/hub');
const { BadRequestError, NotFoundError } = require('../errors');

const toTab = (t) => ({ id: t.id, title: t.title, position: t.position, html: t.content_html, updatedAt: t.updated_at });

exports.toTab = toTab;

exports.list = async (documentId) => {
  let tabs = await tabRepo.listForDocument(documentId);
  if (!tabs.length) tabs = [await tabRepo.create({ document_id: documentId, title: 'Tab 1', position: 0 })];
  return tabs.map(toTab);
};

exports.createFirst = (documentId, html = '') =>
  tabRepo.create({ document_id: documentId, title: 'Tab 1', position: 0, content_html: html });

exports.create = async (documentId, { title }) => {
  const tabs = await tabRepo.listForDocument(documentId);
  const position = tabs.length ? Math.max(...tabs.map((t) => t.position)) + 1 : 0;
  const tab = await tabRepo.create({ document_id: documentId, title: title || `Tab ${tabs.length + 1}`, position });
  hub.notify(documentId, { type: 'tabs' });
  return toTab(tab);
};

const findInDocument = async (documentId, tabId) => {
  const tab = await tabRepo.findById(tabId);
  if (!tab || tab.document_id !== documentId) throw new NotFoundError('Tab not found');
  return tab;
};

exports.update = async (documentId, tabId, { title, position, content }) => {
  await findInDocument(documentId, tabId);
  const fields = {};
  if (title !== undefined) fields.title = title;
  if (position !== undefined) fields.position = position;
  if (content !== undefined) fields.content_html = sanitize.clean(content);
  const tab = await tabRepo.update(tabId, fields);
  if (title !== undefined || position !== undefined) hub.notify(documentId, { type: 'tabs' });
  return toTab(tab);
};

// Reorder: ids in their new order.
exports.reorder = async (documentId, ids) => {
  const tabs = await tabRepo.listForDocument(documentId);
  const known = new Set(tabs.map((t) => t.id));
  if (ids.length !== tabs.length || !ids.every((id) => known.has(id))) throw new BadRequestError('Tab list does not match');
  await Promise.all(ids.map((id, position) => tabRepo.update(id, { position })));
  hub.notify(documentId, { type: 'tabs' });
  return exports.list(documentId);
};

exports.remove = async (documentId, tabId) => {
  await findInDocument(documentId, tabId);
  const tabs = await tabRepo.listForDocument(documentId);
  if (tabs.length <= 1) throw new BadRequestError('A document needs at least one tab');
  await tabRepo.remove(tabId);
  hub.notify(documentId, { type: 'tabs', removed: tabId });
};

// Content of all tabs, for exports and version snapshots.
exports.snapshot = async (documentId) =>
  (await tabRepo.listForDocument(documentId)).map((t) => ({ id: t.id, title: t.title, position: t.position, html: t.content_html }));
