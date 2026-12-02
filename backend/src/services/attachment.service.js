const attachmentRepo = require('../repositories/attachment.repo');
const storageService = require('./storage.service');
const { ForbiddenError, NotFoundError } = require('../errors');

const toPublic = (a) => ({
  id: a.id,
  documentId: a.document_id,
  name: a.original_name,
  mimeType: a.mime_type,
  size: a.size_bytes,
  uploadedBy: a.uploader,
  createdAt: a.created_at,
});

exports.list = async (documentId) => (await attachmentRepo.listForDocument(documentId)).map(toPublic);

exports.add = async (documentId, userId, file) => {
  const storagePath = await storageService.upload(documentId, file);
  const row = await attachmentRepo.create({
    document_id: documentId,
    uploaded_by: userId,
    original_name: file.originalname,
    mime_type: file.mimetype,
    size_bytes: file.size,
    storage_path: storagePath,
  });
  return toPublic(row);
};

exports.findById = async (id) => {
  const a = await attachmentRepo.findById(id);
  if (!a) throw new NotFoundError('Attachment not found');
  return a;
};

exports.downloadUrl = async (attachment) => ({
  url: await storageService.signedUrl(attachment.storage_path, attachment.original_name),
  name: attachment.original_name,
});

exports.remove = async (attachment, userId, role) => {
  if (role !== 'owner' && attachment.uploaded_by !== userId) {
    throw new ForbiddenError('Only the owner or the uploader can delete this attachment');
  }
  await storageService.removeMany([attachment.storage_path]);
  await attachmentRepo.remove(attachment.id);
};
