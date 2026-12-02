// One-off: move base64 (data:) images out of documents into the public `doc-images` bucket.
// Rewrites tab HTML, the live Yjs state, version snapshots and the legacy documents.content.
//
//   npm run migrate:images -- --dry-run   (report only)
//   npm run migrate:images
//
// Close every open document in the browser first: an open document is held in the server's
// memory and would write its old (base64) state back.
require('dotenv').config();
const crypto = require('crypto');
const Y = require('yjs');
const supabase = require('../src/config/supabase');
const storage = require('../src/services/storage.service');

const DRY = process.argv.includes('--dry-run');
const DATA_URL = /data:image\/(png|jpe?g|gif|webp);base64,([A-Za-z0-9+/]+={0,2})/gi;
const MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };

const uploaded = new Map(); // sha1 of data URL -> public URL (same picture is uploaded once)
let found = 0;
let bytes = 0;

const toUrl = async (documentId, dataUrl) => {
  const m = /^data:image\/(png|jpe?g|gif|webp);base64,(.+)$/i.exec(dataUrl);
  if (!m) return null;
  const hash = crypto.createHash('sha1').update(dataUrl).digest('hex');
  const key = `${documentId}:${hash}`;
  if (uploaded.has(key)) return uploaded.get(key);
  found += 1;
  const buffer = Buffer.from(m[2], 'base64');
  bytes += buffer.length;
  const url = DRY ? `(dry-run ${hash.slice(0, 8)})` : await storage.uploadImage(documentId, { buffer, mimetype: MIME[m[1].toLowerCase()] });
  uploaded.set(key, url);
  return url;
};

const replaceHtml = async (documentId, html) => {
  if (!html || !/data:image\//i.test(html)) return null;
  let out = html;
  for (const m of new Set(html.match(DATA_URL) || [])) {
    const url = await toUrl(documentId, m);
    if (url) out = out.split(m).join(url);
  }
  return out === html ? null : out;
};

// Walk every XmlFragment of a Yjs doc and swap data: src attributes. Returns new base64 state or null.
const replaceYdoc = async (documentId, base64) => {
  if (!base64) return null;
  const doc = new Y.Doc();
  Y.applyUpdate(doc, Buffer.from(base64, 'base64'));
  const jobs = [];
  const walk = (node) => {
    if (node instanceof Y.XmlElement) {
      const src = node.getAttribute('src');
      if (typeof src === 'string' && src.startsWith('data:image/')) jobs.push([node, src]);
    }
    if (node instanceof Y.XmlElement || node instanceof Y.XmlFragment) node.toArray().forEach(walk);
  };
  doc.share.forEach((_type, name) => { if (name.startsWith('tab-') || name === 'default') walk(doc.getXmlFragment(name)); });
  if (!jobs.length) return null;
  const urls = [];
  for (const [, src] of jobs) urls.push(await toUrl(documentId, src));
  doc.transact(() => jobs.forEach(([node], i) => { if (urls[i]) node.setAttribute('src', urls[i]); }));
  return Buffer.from(Y.encodeStateAsUpdate(doc)).toString('base64');
};

const check = (res, what) => { if (res.error) throw new Error(`${what}: ${res.error.message}`); return res.data; };

(async () => {
  const docs = check(await supabase.from('documents').select('id, title, content, ydoc'), 'documents');
  let changed = 0;
  for (const d of docs) {
    const before = found;
    const updates = {};
    const content = await replaceHtml(d.id, d.content);
    if (content) updates.content = content;
    const ydoc = await replaceYdoc(d.id, d.ydoc);
    if (ydoc) updates.ydoc = ydoc;
    if (Object.keys(updates).length && !DRY) check(await supabase.from('documents').update(updates).eq('id', d.id), `document ${d.id}`);

    const tabs = check(await supabase.from('document_tabs').select('id, content_html').eq('document_id', d.id), 'tabs');
    for (const t of tabs) {
      const html = await replaceHtml(d.id, t.content_html);
      if (html && !DRY) check(await supabase.from('document_tabs').update({ content_html: html }).eq('id', t.id), `tab ${t.id}`);
    }

    const versions = check(await supabase.from('document_versions').select('id, ydoc, snapshot').eq('document_id', d.id), 'versions');
    for (const v of versions) {
      const vu = {};
      const vy = await replaceYdoc(d.id, v.ydoc);
      if (vy) vu.ydoc = vy;
      if (Array.isArray(v.snapshot) && JSON.stringify(v.snapshot).includes('data:image/')) {
        vu.snapshot = [];
        for (const tab of v.snapshot) vu.snapshot.push({ ...tab, html: (await replaceHtml(d.id, tab.html)) ?? tab.html });
      }
      if (Object.keys(vu).length && !DRY) check(await supabase.from('document_versions').update(vu).eq('id', v.id), `version ${v.id}`);
    }

    if (found > before) {
      changed += 1;
      console.log(`${DRY ? '[dry-run] ' : ''}${d.title || d.id}: ${found - before} image(s)`);
    }
  }
  console.log(`\n${DRY ? 'Would move' : 'Moved'} ${found} image(s), ${(bytes / 1024 / 1024).toFixed(1)} MB, in ${changed} document(s).`);
})().catch((err) => { console.error(err.message); process.exit(1); });
