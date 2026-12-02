const path = require('path');
const multer = require('multer');
const env = require('../config/env');
const { BadRequestError } = require('../errors');

const IMPORT_EXT = ['.txt', '.md', '.markdown', '.docx', '.html', '.htm'];
// No executables or scripts. Keep in sync with frontend constants/config.js FILE_TYPES.
const ATTACH_EXT = [
  ...IMPORT_EXT, '.rtf', '.doc', '.odt', '.pdf',
  '.csv', '.xls', '.xlsx', '.ods', '.ppt', '.pptx', '.odp',
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg',
  '.mp3', '.wav', '.m4a', '.mp4', '.mov', '.webm',
  '.zip', '.rar', '.7z', '.json', '.xml',
];

const make = (allowed) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: env.maxUploadMb * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!allowed.includes(ext)) return cb(new BadRequestError(`File type not allowed. Allowed: ${allowed.join(', ')}`));
      cb(null, true);
    },
  }).single('file');

const requireFile = (req, res, next) => (req.file ? next() : next(new BadRequestError('No file uploaded (field name: "file")')));

exports.importFile = [make(IMPORT_EXT), requireFile];
exports.attachmentFile = [make(ATTACH_EXT), requireFile];

// Inline page images: raster only (checked by extension here and by MIME type in the controller).
exports.imageFile = [
  multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => (['.png', '.jpg', '.jpeg', '.gif', '.webp'].includes(path.extname(file.originalname).toLowerCase())
      ? cb(null, true) : cb(new BadRequestError('Only PNG, JPG, GIF or WebP images'))),
  }).single('file'),
  requireFile,
];
