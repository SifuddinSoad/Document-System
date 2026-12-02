const sanitizeHtml = require('sanitize-html');

// Allowlist matching what the editor can produce (TipTap extensions in frontend/src/hooks/useRichEditor.js).
const COLOR = [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d\s.,%]+\)$/i, /^inherit$/];
const BLOCK_STYLES = {
  'text-align': [/^(left|center|right|justify)$/],
  'line-height': [/^\d(\.\d{1,2})?$/],
  'margin-left': [/^\d{1,3}px$/],
};

const OPTIONS = {
  allowedTags: [
    'p', 'br', 'h1', 'h2', 'h3', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'span', 'mark',
    'ul', 'ol', 'li', 'blockquote', 'hr', 'a', 'img', 'label', 'input', 'div',
  ],
  allowedAttributes: {
    span: ['style', 'class', 'data-old', 'data-comment-id'],
    mark: ['style', 'data-color'],
    a: ['href', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    ul: ['data-type'],
    li: ['data-type', 'data-checked'],
    input: ['type', 'checked', 'disabled'],
    p: ['style', 'data-suggest-old', 'data-suggest-split'], h1: ['style', 'data-suggest-old', 'data-suggest-split'], h2: ['style', 'data-suggest-old', 'data-suggest-split'], h3: ['style', 'data-suggest-old', 'data-suggest-split'],
  },
  allowedClasses: { span: ['suggest-ins', 'suggest-del', 'suggest-fmt', 'comment-mark'] },
  allowedStyles: {
    span: { 'font-size': [/^\d{1,2}(px|pt)$/], 'font-family': [/^[\w\s"',-]{1,80}$/], color: COLOR },
    mark: { 'background-color': COLOR, color: COLOR },
    p: BLOCK_STYLES, h1: BLOCK_STYLES, h2: BLOCK_STYLES, h3: BLOCK_STYLES,
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  allowedSchemesByTag: { img: ['http', 'https', 'data'] },
  allowedSchemesAppliedToAttributes: ['href', 'src'],
  transformTags: {
    b: 'strong',
    i: 'em',
    strike: 's',
    h4: 'h3', h5: 'h3', h6: 'h3',
    a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }),
  },
  // Only checkbox inputs (task lists) survive; data: images must be raster images.
  exclusiveFilter: (frame) =>
    (frame.tag === 'input' && frame.attribs.type !== 'checkbox') ||
    (frame.tag === 'img' && /^data:/i.test(frame.attribs.src || '') && !/^data:image\/(png|jpe?g|gif|webp);base64,/i.test(frame.attribs.src)),
};

// Big data-URL images make sanitize-html slow (seconds per MB, blocking the whole server).
// Swap each strictly-valid raster data URL for a short placeholder, sanitize, then put it back.
const DATA_IMG = /(["'])(data:image\/(?:png|jpe?g|gif|webp);base64,)([A-Za-z0-9+/]+={0,2})\1/gi;
const HOLDER = /data:image\/(?:png|jpe?g|gif|webp);base64,__img(\d+)__/gi;

exports.clean = (html = '') => {
  const images = [];
  const light = html.replace(DATA_IMG, (_m, q, prefix, data) => {
    images.push(data);
    return `${q}${prefix}__img${images.length - 1}__${q}`;
  });
  const clean = sanitizeHtml(light, OPTIONS);
  return clean.replace(HOLDER, (m, i) => (images[i] === undefined ? m : m.replace(`__img${i}__`, images[i])));
};
