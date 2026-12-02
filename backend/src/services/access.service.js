const { ForbiddenError } = require('../errors');

// Roles: owner (documents.owner_id) > editor > suggester > commenter > viewer (document_shares.role).
// "Anyone with the link" (documents.link_access) grants a role to callers that present link_token.
const RANK = { viewer: 1, commenter: 2, suggester: 3, editor: 4, owner: 5 };
exports.RANK = RANK;

exports.hasAtLeast = (role, minRole) => Boolean(role) && RANK[role] >= RANK[minRole];

exports.assertAtLeast = (role, minRole, message) => {
  if (!exports.hasAtLeast(role, minRole)) {
    throw new ForbiddenError(message || `This action requires ${minRole} access`);
  }
};

const higher = (a, b) => ((RANK[a] || 0) >= (RANK[b] || 0) ? a : b);

// Effective role of a user for a document: owner, else the best of their share and the link role.
exports.resolveRole = (document, userId, shareRole, linkKey) => {
  if (document.owner_id === userId) return 'owner';
  const linkRole =
    document.link_access && document.link_access !== 'restricted' && linkKey && linkKey === document.link_token
      ? document.link_access
      : null;
  return higher(shareRole, linkRole) || null;
};

// Viewers and commenters cannot download / print / copy when the owner restricted it.
exports.canExport = (document, role) => !document.restrict_copy || exports.hasAtLeast(role, 'suggester');
