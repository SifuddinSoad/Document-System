const path = require('path');
const mammoth = require('mammoth');
const { marked } = require('marked');
const sanitize = require('./sanitize.service');
const storageService = require('./storage.service');
const { BadRequestError } = require('../errors');

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const txtToHtml = (text) =>
  text
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`)
    .join('');

exports.IMPORT_EXTENSIONS = ['.txt', '.md', '.markdown', '.docx', '.html', '.htm'];

// Pictures inside imported files (Word, HTML) arrive as base64: store them like page images.
const DATA_IMG = /data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/]+={0,2}/gi;
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
const moveImages = async (html) => {
  const found = [...new Set(html.match(DATA_IMG) || [])];
  let out = html;
  for (const dataUrl of found) {
    const [, type, data] = /^data:image\/(\w+);base64,(.+)$/i.exec(dataUrl);
    try {
      const url = await storageService.uploadImage('imported', { buffer: Buffer.from(data, 'base64'), mimetype: MIME[type.toLowerCase()] });
      out = out.split(dataUrl).join(url);
    } catch {
      /* keep the inline image if storage is unavailable */
    }
  }
  return out;
};

// Convert an uploaded file into sanitized editor HTML.
exports.toHtml = async (file) => {
  const ext = path.extname(file.originalname).toLowerCase();
  let html;
  if (ext === '.txt') html = txtToHtml(file.buffer.toString('utf8'));
  else if (ext === '.md' || ext === '.markdown') html = marked.parse(file.buffer.toString('utf8'));
  else if (ext === '.docx') {
    try {
      ({ value: html } = await mammoth.convertToHtml({ buffer: file.buffer }));
    } catch {
      throw new BadRequestError('Could not read this .docx file');
    }
  } else if (ext === '.html' || ext === '.htm') {
    const raw = file.buffer.toString('utf8');
    html = (/<body[^>]*>([\s\S]*)<\/body>/i.exec(raw) || [null, raw])[1];
  } else throw new BadRequestError('Only .txt, .md, .docx and .html files can be imported');

  return moveImages(sanitize.clean(html));
};

exports.titleFromFilename = (name) => path.basename(name, path.extname(name)).slice(0, 200) || 'Imported document';
