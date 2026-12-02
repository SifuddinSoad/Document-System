const HTMLtoDOCX = require('html-to-docx');
const { BadRequestError } = require('../errors');

const safeFilename = (title) => (title || 'document').replace(/[^\w\s.-]+/g, '').trim().slice(0, 100) || 'document';

const wrap = (title, body) =>
  `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title></head><body>${body}</body></html>`;

// Server-side exports. Plain text / Markdown / HTML / PDF are generated in the browser.
exports.export = async (doc, format) => {
  const name = safeFilename(doc.title);
  if (format === 'docx') {
    // Suggested deletions are dropped and insertions kept as plain text in the export.
    const body = (doc.content || '')
      .replace(/<span class="suggest-del">[\s\S]*?<\/span>/g, '')
      .replace(/<span class="suggest-ins">([\s\S]*?)<\/span>/g, '$1');
    const buffer = await HTMLtoDOCX(wrap(doc.title, body), null, { title: doc.title, font: 'Arial', fontSize: 22 });
    return {
      buffer,
      filename: `${name}.docx`,
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
  }
  throw new BadRequestError('Unsupported export format');
};
