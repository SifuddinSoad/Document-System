const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const importService = require('../services/import.service');
const documentService = require('../services/document.service');

// File → brand-new document owned by the caller.
exports.importAsNew = asyncHandler(async (req, res) => {
  const content = await importService.toHtml(req.file);
  const doc = await documentService.create(req.user.id, {
    title: importService.titleFromFilename(req.file.originalname),
    content,
  });
  res.status(201).json(new ApiResponse(201, doc, 'Document imported'));
});

// File → content for an existing document. mode=preview returns HTML for the editor
// to insert at the cursor; append/replace save on the server.
exports.importInto = asyncHandler(async (req, res) => {
  const html = await importService.toHtml(req.file);
  const mode = req.query.mode || 'preview';
  if (mode === 'preview') return res.status(200).json(new ApiResponse(200, { html }));

  const content = mode === 'replace' ? html : `${req.document.content || ''}${html}`;
  const doc = await documentService.update(req.document.id, req.role, { content });
  res.status(200).json(new ApiResponse(200, doc, 'Content imported'));
});
