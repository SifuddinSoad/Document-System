# Architecture

## Overview

```
Browser (React + TipTap)
   │  HTTPS  /api/v1/*        REST: auth, documents, sharing, tabs, comments, versions, uploads, export
   │  WSS    /collab          Yjs sync + awareness (cursors, presence) + live notices
   ▼
nginx (frontend container)  ── serves the built SPA, proxies /api and /collab
   ▼
Node.js process (backend container)
   ├─ Express app   routes → middlewares → controllers → services → repositories
   └─ Hocuspocus    Yjs documents, auth on connect, persistence hooks
   ▼
Supabase
   ├─ Postgres     users, documents, document_shares, document_tabs, comments, document_versions, attachments
   └─ Storage      attachments (private, 60 s signed URLs) · doc-images (public, random paths)
```

One backend process serves both REST and WebSocket on the same port, so REST handlers can talk to the live Yjs documents directly (version restore, broadcasting changes).

## Backend layers

| Layer | Responsibility |
|---|---|
| `routes/v1` | URL → middleware chain → controller |
| `middlewares` | `auth` (JWT), `validate` (Joi), `loadDocument(minRole)` (access check), `upload` (multer, memory), `errorHandler` |
| `controllers` | Read the request, call a service, send `{ success, statusCode, message, data }` |
| `services` | Business rules: access, sharing, tabs, comments, versions, import/export, sanitizing, storage |
| `repositories` | Supabase queries; errors mapped to `AppError` subclasses |

Configuration is read in one place (`config/env.js`) and fails fast if required variables are missing.

## Security model

- **Own auth:** bcrypt password hashes + JWT. The token carries id, name and email, so requests need no user lookup.
- **Service-role key on the server only.** It bypasses Postgres Row Level Security, so **every document access goes through `loadDocument(minRole)` / `access.service`**.
- **No access → 404.** Callers never learn that a document exists.
- **Roles:** owner (documents.owner_id) > editor > suggester > commenter > viewer (document_shares.role).
- **Link sharing:** `documents.link_access` + a random `link_token`, sent as `?key=` or the `X-Doc-Key` header. The effective role is the higher of the share role and the link role.
- **Restrict copy:** export returns 403 for viewers and commenters. The UI also hides download, print and copy.
- **HTML sanitizing:** every saved or imported HTML goes through an allowlist (`sanitize.service`): tags, attributes, classes, styles, URL schemes. Inline base64 images must be raster types.
- **Uploads:** extension allowlist, size limits, no executables. Attachments stay in a private bucket and download through short-lived signed URLs.

## Realtime collaboration

- **One `Y.Doc` per document.** Each tab is a `Y.XmlFragment` named `tab-<tabId>`, bound to TipTap through the Collaboration extension (`field` option). One connection syncs every tab.
- **Authentication:** the connection token is `{ t: JWT, k?: linkKey }`, checked with the same rules as REST. Viewers get read-only connections.
- **Persistence:** the Yjs state is stored as base64 in `documents.ydoc`, debounced 2 s (max 10 s).
- **HTML snapshot:** the client that makes a change also saves the tab's HTML to `document_tabs.content_html`. This HTML feeds export, previews, version snapshots and first-time seeding.
- **Seeding:** the first time a tab opens in realtime, its saved HTML is loaded into the empty fragment once. A `seeded` Y.Map guards this so it never happens twice. Read-only users never seed; they see the saved HTML until an editor opens the tab.
- **Presence:** the Yjs awareness protocol carries name and color, rendered as colored cursors and avatars.
- **Live notices:** `collab/hub.notify(docId, { type })` broadcasts a stateless message ('tabs', 'comments', 'versions', 'access'). Clients refetch that resource, so nothing polls.

## Editor (frontend)

TipTap v2 (ProseMirror) with custom extensions in `src/utils/tiptap/`:

| Extension | What it does |
|---|---|
| `Suggestion` | Suggesting mode. Insertions and deletions become marks, formatting changes keep the old marks in `data-old`, and paragraph changes keep the old attributes in `data-suggest-old`. Accept or reject one suggestion or all of them. Remote Yjs transactions are ignored. |
| `Comment` | Comment mark `span.comment-mark[data-comment-id]` with a client-generated uuid. Threads live in the `comments` table. |
| `Pagination` | Purely visual pages. Measures top-level blocks and adds padding decorations so a block that would cross a page edge starts on the next sheet. Nothing is stored in the document. |
| `ResizableImage` | Image node view with a corner drag handle. The width is saved as an attribute. |
| `FontSize`, `LineHeight`, `Indent`, `SearchReplace` | Toolbar features |

Modes: Editing, Suggesting and Viewing. Suggesters are limited to Suggesting mode in the UI.

## Data model (main tables)

| Table | Key columns |
|---|---|
| `users` | id, name, email, password_hash |
| `documents` | id, title, owner_id, content (legacy HTML), ydoc (base64 Yjs state), link_access, link_token, restrict_copy |
| `document_shares` | document_id, user_id, role |
| `document_tabs` | id, document_id, title, position, content_html |
| `comments` | id, document_id, tab_id, author_id, parent_id, body, quote, resolved |
| `document_versions` | id, document_id, author_id, name, ydoc, snapshot (jsonb: per-tab HTML) |
| `attachments` | id, document_id, uploaded_by, original_name, mime_type, size_bytes, storage_path |

## Key flows

- **Open a document:**
  1. `GET /documents/:id` and `GET /documents/:id/tabs` (role is resolved here).
  2. A WebSocket connects to `/collab` with the JWT and link key.
  3. Yjs syncs, and TipTap binds to `tab-<activeTabId>`.
- **Edit:** a ProseMirror transaction becomes a Yjs update, which goes to every peer. The server stores it (debounced). The author's client also PATCHes the tab HTML.
- **Restore a version:**
  1. The current state is saved as a "Before restore" version.
  2. Each tab fragment is replaced with the snapshot through `hocuspocus.openDirectConnection`.
  3. Deleted tabs are recreated, and clients are notified.
- **Images in the page:** the image is uploaded to `doc-images/<docId>/<uuid>.ext` and the page stores only its URL. This keeps autosaves, Yjs state and versions small; inline base64 had made each save several MB.
- **Export:** txt, md, html and pdf are generated in the browser (pdf with html2pdf.js). docx comes from the server (`html-to-docx`), either for one tab or the whole document with a heading per tab.

## Deployment

- Docker: `backend` (Node 22, API and WebSocket) and `frontend` (nginx serving the SPA, proxying `/api` and `/collab`, with SPA fallback). Defined in `docker-compose.yml` and deployed with Dokploy on a VPS behind Traefik and HTTPS.
- Realtime needs a long-running process. Serverless functions cannot hold WebSockets.

## Trade-offs and limits

- **Suggester enforcement is client-side.** The server cannot inspect Yjs diffs, so it cannot stop a crafted client from editing directly. REST still enforces roles on everything else.
- **Pagination is visual only.** A single block taller than a page, such as a huge image, overflows it.
- **`doc-images` is a public bucket.** Paths are unguessable, the same model Google Docs uses for image URLs. Attachments stay private.
- **One backend instance.** Scaling horizontally would need a shared Hocuspocus layer, such as the Redis extension.
