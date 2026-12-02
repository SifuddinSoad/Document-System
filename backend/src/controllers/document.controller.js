const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const documentService = require('../services/document.service');
const accessService = require('../services/access.service');

exports.list = asyncHandler(async (req, res) => {
  const docs = await documentService.list(req.user.id, req.query);
  res.status(200).json(new ApiResponse(200, docs));
});

exports.create = asyncHandler(async (req, res) => {
  const doc = await documentService.create(req.user.id, req.body);
  res.status(201).json(new ApiResponse(201, doc, 'Document created'));
});

exports.get = asyncHandler(async (req, res) => {
  const doc = documentService.toDetail(req.document, req.role);
  res.status(200).json(new ApiResponse(200, doc));
});

exports.update = asyncHandler(async (req, res) => {
  if (req.body.title !== undefined) accessService.assertAtLeast(req.role, 'editor', 'Only editors can rename this document');
  const doc = await documentService.update(req.document.id, req.role, req.body);
  res.status(200).json(new ApiResponse(200, doc, 'Saved'));
});

exports.remove = asyncHandler(async (req, res) => {
  accessService.assertAtLeast(req.role, 'owner', 'Only the owner can delete this document');
  await documentService.remove(req.document.id);
  res.status(200).json(new ApiResponse(200, null, 'Document deleted'));
});

const exportService = require('../services/export.service');
const tabService = require('../services/tab.service');
const { ForbiddenError, NotFoundError } = require('../errors');

const escapeHtml = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

exports.exportFile = asyncHandler(async (req, res) => {
  if (!accessService.canExport(req.document, req.role)) throw new ForbiddenError('The owner has turned off downloading for viewers and commenters');
  // One tab (?tab=) or the whole document (every tab, each under its title).
  const tabs = await tabService.snapshot(req.document.id);
  let content;
  if (req.query.tab) {
    const tab = tabs.find((t) => t.id === req.query.tab);
    if (!tab) throw new NotFoundError('Tab not found');
    content = tab.html;
  } else {
    content = tabs.length > 1 ? tabs.map((t) => `<h1>${escapeHtml(t.title)}</h1>${t.html}`).join('') : (tabs[0]?.html ?? req.document.content);
  }
  const { buffer, filename, contentType } = await exportService.export({ ...req.document, content }, req.query.format);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`);
  res.send(buffer);
});
