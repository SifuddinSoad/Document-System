const commentRepo = require('../repositories/comment.repo');
const accessService = require('./access.service');
const hub = require('../collab/hub');
const { ForbiddenError, NotFoundError, BadRequestError } = require('../errors');

const toComment = (c) => ({
  id: c.id,
  tabId: c.tab_id,
  parentId: c.parent_id,
  body: c.body,
  quote: c.quote,
  resolved: c.resolved,
  author: c.author,
  createdAt: c.created_at,
  updatedAt: c.updated_at,
});

exports.list = async (documentId) => (await commentRepo.listForDocument(documentId)).map(toComment);

exports.create = async (documentId, userId, { body, quote, tabId, parentId, id }) => {
  if (parentId) {
    const parent = await commentRepo.findById(parentId);
    if (!parent || parent.document_id !== documentId) throw new NotFoundError('Comment not found');
    if (parent.parent_id) throw new BadRequestError('Reply to the thread, not to a reply');
  }
  const row = await commentRepo.create({
    ...(id && { id }), // client-generated id, so the editor mark can reference it before the round trip
    document_id: documentId,
    author_id: userId,
    body,
    quote: quote || null,
    tab_id: tabId || null,
    parent_id: parentId || null,
  });
  hub.notify(documentId, { type: 'comments' });
  return toComment(row);
};

const own = async (documentId, commentId) => {
  const c = await commentRepo.findById(commentId);
  if (!c || c.document_id !== documentId) throw new NotFoundError('Comment not found');
  return c;
};

// Body: author only. Resolve: author or editor+.
exports.update = async (documentId, user, role, commentId, { body, resolved }) => {
  const c = await own(documentId, commentId);
  const isAuthor = c.author_id === user.id;
  if (body !== undefined && !isAuthor) throw new ForbiddenError('Only the author can edit this comment');
  if (resolved !== undefined && !isAuthor && !accessService.hasAtLeast(role, 'editor')) {
    throw new ForbiddenError('Only the author or an editor can resolve this comment');
  }
  const fields = {};
  if (body !== undefined) fields.body = body;
  if (resolved !== undefined) fields.resolved = resolved;
  const row = await commentRepo.update(commentId, fields);
  hub.notify(documentId, { type: 'comments' });
  return toComment(row);
};

exports.remove = async (documentId, user, role, commentId) => {
  const c = await own(documentId, commentId);
  if (c.author_id !== user.id && role !== 'owner') throw new ForbiddenError('Only the author or the owner can delete this comment');
  await commentRepo.remove(commentId);
  hub.notify(documentId, { type: 'comments' });
};
