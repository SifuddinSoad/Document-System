// Dev: separate backend on :5000. Production (Vercel): same domain, /api is routed to the backend service.
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '/api/v1');
export const TOKEN_KEY = 'docs.token';
export const AUTOSAVE_DELAY_MS = 1000;
// Upload types, grouped for the UI. Keep in sync with backend middlewares/upload.js.
export const IMPORT_TYPES = [
  { label: 'Word', exts: ['.docx'] },
  { label: 'Text', exts: ['.txt'] },
  { label: 'Markdown', exts: ['.md', '.markdown'] },
  { label: 'Web page', exts: ['.html', '.htm'] },
];
export const ATTACH_TYPES = [
  { label: 'Documents', exts: ['.pdf', '.docx', '.doc', '.odt', '.rtf', '.txt', '.md', '.markdown', '.html', '.htm'] },
  { label: 'Spreadsheets', exts: ['.xlsx', '.xls', '.ods', '.csv'] },
  { label: 'Presentations', exts: ['.pptx', '.ppt', '.odp'] },
  { label: 'Images', exts: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.svg'] },
  { label: 'Audio & video', exts: ['.mp3', '.wav', '.m4a', '.mp4', '.mov', '.webm'] },
  { label: 'Archives & data', exts: ['.zip', '.rar', '.7z', '.json', '.xml'] },
];
const toAccept = (groups) => groups.flatMap((g) => g.exts).join(',');
export const IMPORT_ACCEPT = toAccept(IMPORT_TYPES);
export const ATTACH_ACCEPT = toAccept(ATTACH_TYPES);
export const MAX_UPLOAD_MB = 20;
export const ROLE_LABELS = { owner: 'Owner', editor: 'Editor', suggester: 'Suggester', commenter: 'Commenter', viewer: 'Viewer' };
export const SHARE_ROLES = ['viewer', 'commenter', 'suggester', 'editor'];
// Realtime server (Hocuspocus) lives on the API host at /collab.
// Realtime WebSocket. Set VITE_COLLAB_URL when it runs on another host (Vercel functions cannot hold WebSockets).
const absoluteApi = new URL(API_BASE_URL, typeof window !== 'undefined' ? window.location.origin : 'http://localhost').href;
export const COLLAB_URL = import.meta.env.VITE_COLLAB_URL || absoluteApi.replace(/^http/, 'ws').replace(/\/api\/v1\/?$/, '/collab');
export const RANK = { viewer: 1, commenter: 2, suggester: 3, editor: 4, owner: 5 };
export const atLeast = (role, min) => (RANK[role] || 0) >= RANK[min];
