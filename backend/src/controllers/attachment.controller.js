const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const attachmentService = require('../services/attachment.service');
const documentRepo = require('../repositories/document.repo');
const { NotFoundError } = require('../errors');
const accessService = require('../services/access.service');

// Resolve an attachment and the caller's role on its document (404 if no access).
const loadWithRole = async (req) => {
  const attachment = await attachmentService.findById(req.params.id);
  const found = await documentRepo.findWithShare(attachment.document_id, req.user.id);
  const role = found && accessService.resolveRole(found.document, req.user.id, found.shareRole, req.get('x-doc-key') || req.query.key);
  if (!role) throw new NotFoundError('Attachment not found');
  return { attachment, role };
};

exports.list = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, await attachmentService.list(req.document.id)));
});

exports.add = asyncHandler(async (req, res) => {
  const attachment = await attachmentService.add(req.document.id, req.user.id, req.file);
  res.status(201).json(new ApiResponse(201, attachment, 'File attached'));
});

exports.download = asyncHandler(async (req, res) => {
  const { attachment } = await loadWithRole(req);
  res.status(200).json(new ApiResponse(200, await attachmentService.downloadUrl(attachment)));
});

exports.remove = asyncHandler(async (req, res) => {
  const { attachment, role } = await loadWithRole(req);
  await attachmentService.remove(attachment, req.user.id, role);
  res.status(200).json(new ApiResponse(200, null, 'Attachment deleted'));
});
