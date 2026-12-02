const crypto = require('crypto');
const supabase = require('../config/supabase');
const env = require('../config/env');
const { AppError } = require('../errors');

const bucket = () => supabase.storage.from(env.storageBucket);

const safeName = (name) => name.replace(/[^\w.\-]+/g, '_').slice(-100);

exports.upload = async (documentId, file) => {
  const path = `${documentId}/${crypto.randomUUID()}-${safeName(file.originalname)}`;
  const { error } = await bucket().upload(path, file.buffer, { contentType: file.mimetype, upsert: false });
  if (error) throw new AppError(`Storage upload failed: ${error.message}`, 502);
  return path;
};

exports.signedUrl = async (path, downloadName) => {
  const { data, error } = await bucket().createSignedUrl(path, 60, { download: downloadName });
  if (error) throw new AppError(`Could not create download link: ${error.message}`, 502);
  return data.signedUrl;
};

exports.removeMany = async (paths) => {
  if (!paths.length) return;
  const { error } = await bucket().remove(paths);
  if (error) throw new AppError(`Storage delete failed: ${error.message}`, 502);
};

// ---- Inline document images (public bucket, unguessable paths) ----
// Images inside the page are stored here instead of as base64 in the HTML/Yjs state,
// which made every autosave, Yjs store and version snapshot upload megabytes.
const IMAGE_BUCKET = 'doc-images';
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
let imageBucketReady = null;

const ensureImageBucket = () => {
  if (!imageBucketReady) {
    imageBucketReady = (async () => {
      const { data } = await supabase.storage.getBucket(IMAGE_BUCKET);
      if (data) return;
      const { error } = await supabase.storage.createBucket(IMAGE_BUCKET, {
        public: true, fileSizeLimit: '10MB', allowedMimeTypes: IMAGE_TYPES,
      });
      if (error && !/exists/i.test(error.message)) throw new AppError(`Could not create image storage: ${error.message}`, 502);
    })().catch((err) => { imageBucketReady = null; throw err; });
  }
  return imageBucketReady;
};

exports.IMAGE_TYPES = IMAGE_TYPES;

exports.uploadImage = async (documentId, file) => {
  await ensureImageBucket();
  const ext = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp' }[file.mimetype];
  const path = `${documentId}/${crypto.randomUUID()}.${ext}`;
  const images = supabase.storage.from(IMAGE_BUCKET);
  const { error } = await images.upload(path, file.buffer, { contentType: file.mimetype, cacheControl: '31536000', upsert: false });
  if (error) throw new AppError(`Image upload failed: ${error.message}`, 502);
  return images.getPublicUrl(path).data.publicUrl;
};

// All page images of a document (on document delete).
exports.removeImages = async (documentId) => {
  const images = supabase.storage.from(IMAGE_BUCKET);
  const { data, error } = await images.list(documentId, { limit: 1000 });
  if (error || !data?.length) return;
  await images.remove(data.map((f) => `${documentId}/${f.name}`));
};
