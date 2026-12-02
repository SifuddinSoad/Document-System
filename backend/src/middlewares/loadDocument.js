const documentRepo = require('../repositories/document.repo');
const accessService = require('../services/access.service');
const asyncHandler = require('../utils/asyncHandler');
const { NotFoundError } = require('../errors');

// Loads req.params[param] as a document and checks the caller has at least minRole.
// One DB round trip (document + caller's share). A link key (header X-Doc-Key or ?key=)
// adds the "anyone with the link" role. No access → 404 (existence not revealed).
module.exports = (minRole = 'viewer', param = 'id') =>
  asyncHandler(async (req, res, next) => {
    const found = await documentRepo.findWithShare(req.params[param], req.user.id);
    const key = req.get('x-doc-key') || req.query.key;
    const role = found && accessService.resolveRole(found.document, req.user.id, found.shareRole, key);
    if (!role) throw new NotFoundError('Document not found');
    accessService.assertAtLeast(role, minRole);
    req.document = found.document;
    req.role = role;
    next();
  });
