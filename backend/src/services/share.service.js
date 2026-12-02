const shareRepo = require('../repositories/share.repo');
const userRepo = require('../repositories/user.repo');
const { BadRequestError, NotFoundError, ForbiddenError } = require('../errors');

const toMember = (user, role) => ({ id: user.id, name: user.name, email: user.email, role });

exports.list = async (document) => {
  const shares = await shareRepo.listForDocument(document.id);
  return [toMember(document.owner, 'owner'), ...shares.map((s) => toMember(s.user, s.role))];
};

exports.grant = async (document, { email, role }) => {
  const user = await userRepo.findByEmail(email);
  if (!user) throw new NotFoundError('No user with that email. They need to create an account first.');
  if (user.id === document.owner_id) throw new BadRequestError('The owner already has full access');
  const share = await shareRepo.upsert(document.id, user.id, role);
  require('../collab/hub').notify(document.id, { type: 'access' });
  return toMember(share.user, share.role);
};

exports.updateRole = async (document, userId, role) => {
  if (!(await shareRepo.findRole(document.id, userId))) throw new NotFoundError('That user does not have access');
  const share = await shareRepo.upsert(document.id, userId, role);
  require('../collab/hub').notify(document.id, { type: 'access' });
  return toMember(share.user, share.role);
};

// Owner can remove anyone; a collaborator can remove only themselves ("leave").
exports.revoke = async (document, actor, actorRole, userId) => {
  if (actorRole !== 'owner' && actor.id !== userId) throw new ForbiddenError('Only the owner can remove other people');
  const removed = await shareRepo.remove(document.id, userId);
  if (!removed.length) throw new NotFoundError('That user does not have access');
  require('../collab/hub').notify(document.id, { type: 'access' });
};

exports.findUserByEmail = async (email) => {
  const user = await userRepo.findByEmail(email);
  if (!user) throw new NotFoundError('No user with that email');
  return { id: user.id, name: user.name, email: user.email };
};

const documentRepo = require('../repositories/document.repo');
const hub = require('../collab/hub');

exports.setLinkAccess = async (document, access) => {
  const doc = await documentRepo.update(document.id, { link_access: access });
  hub.notify(document.id, { type: 'access' });
  return doc;
};

exports.setSettings = async (document, { restrictCopy }) => {
  const doc = await documentRepo.update(document.id, { restrict_copy: restrictCopy });
  hub.notify(document.id, { type: 'access' });
  return doc;
};

// New owner must already have access; the previous owner stays on as an editor.
exports.transfer = async (document, userId) => {
  if (userId === document.owner_id) throw new BadRequestError('That person already owns this document');
  if (!(await shareRepo.findRole(document.id, userId))) throw new NotFoundError('Share the document with that person first');
  await shareRepo.upsert(document.id, document.owner_id, 'editor');
  await shareRepo.remove(document.id, userId);
  const doc = await documentRepo.update(document.id, { owner_id: userId });
  hub.notify(document.id, { type: 'access' });
  return doc;
};
