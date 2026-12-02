const documentRepo = require('../repositories/document.repo');
const attachmentRepo = require('../repositories/attachment.repo');
const storageService = require('./storage.service');
const sanitize = require('./sanitize.service');
const tabService = require('./tab.service');

const toListItem = (doc, role) => ({
  id: doc.id,
  title: doc.title,
  owner: doc.owner,
  role,
  isOwner: role === 'owner',
  createdAt: doc.created_at,
  updatedAt: doc.updated_at,
});

const toDetail = (doc, role) => ({
  ...toListItem(doc, role),
  content: doc.content,
  linkAccess: doc.link_access || 'restricted',
  restrictCopy: Boolean(doc.restrict_copy),
  ...(role === 'owner' && { linkToken: doc.link_token }), // only the owner can hand out the link
});

exports.toDetail = toDetail;

exports.list = async (userId, { filter = 'all', q } = {}) => {
  // Owned and shared lists are independent: fetch them in parallel.
  const [owned, shared] = await Promise.all([
    filter === 'shared' ? [] : documentRepo.listOwned(userId, q),
    filter === 'owned' ? [] : documentRepo.listShared(userId, q),
  ]);
  return [...owned.map((d) => toListItem(d, 'owner')), ...shared.map((d) => toListItem(d, d.role))].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  );
};

exports.create = async (userId, { title, content } = {}) => {
  const html = content && sanitize.clean(content);
  const doc = await documentRepo.create({ ownerId: userId, title, content: html });
  await tabService.createFirst(doc.id, html || '');
  return toDetail(doc, 'owner');
};

exports.update = async (id, role, { title, content }) => {
  const fields = {};
  if (title !== undefined) fields.title = title;
  if (content !== undefined) fields.content = sanitize.clean(content);
  return toDetail(await documentRepo.update(id, fields), role);
};

exports.remove = async (id) => {
  const attachments = await attachmentRepo.listForDocument(id);
  await storageService.removeMany(attachments.map((a) => a.storage_path));
  await storageService.removeImages(id).catch(() => {}); // page images; a leftover file is harmless
  await documentRepo.remove(id);
};
