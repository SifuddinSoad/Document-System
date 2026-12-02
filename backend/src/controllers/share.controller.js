const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const shareService = require('../services/share.service');
const accessService = require('../services/access.service');

const ownerOnly = (req) => accessService.assertAtLeast(req.role, 'owner', 'Only the owner can manage sharing');

exports.list = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, await shareService.list(req.document)));
});

exports.grant = asyncHandler(async (req, res) => {
  ownerOnly(req);
  const member = await shareService.grant(req.document, req.body);
  res.status(201).json(new ApiResponse(201, member, `Shared with ${member.name}`));
});

exports.update = asyncHandler(async (req, res) => {
  ownerOnly(req);
  const member = await shareService.updateRole(req.document, req.params.userId, req.body.role);
  res.status(200).json(new ApiResponse(200, member, 'Access updated'));
});

exports.revoke = asyncHandler(async (req, res) => {
  await shareService.revoke(req.document, req.user, req.role, req.params.userId);
  res.status(200).json(new ApiResponse(200, null, 'Access removed'));
});

exports.searchUser = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, await shareService.findUserByEmail(req.query.email)));
});

const documentService = require('../services/document.service');

exports.setLink = asyncHandler(async (req, res) => {
  ownerOnly(req);
  const doc = await shareService.setLinkAccess(req.document, req.body.access);
  res.status(200).json(new ApiResponse(200, documentService.toDetail(doc, req.role), 'Link access updated'));
});

exports.setSettings = asyncHandler(async (req, res) => {
  ownerOnly(req);
  const doc = await shareService.setSettings(req.document, req.body);
  res.status(200).json(new ApiResponse(200, documentService.toDetail(doc, req.role), 'Settings updated'));
});

exports.transfer = asyncHandler(async (req, res) => {
  ownerOnly(req);
  const doc = await shareService.transfer(req.document, req.body.userId);
  res.status(200).json(new ApiResponse(200, documentService.toDetail(doc, 'editor'), `Ownership transferred to ${doc.owner.name}`));
});
