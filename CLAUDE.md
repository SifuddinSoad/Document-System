# Doc System — Project Guide

Google-Docs-style app: `frontend/` (React + Vite) and `backend/` (Express + Supabase).
Design: https://claude.ai/artifact/QYnnKcV1uFUSGigm4jXfsP · Plan: `docs/PLAN.md`

## Run
1. Supabase: run `backend/supabase/schema.sql`, then `backend/supabase/schema-v2.sql`, once each in the SQL Editor.
2. `backend/.env`: set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (JWT_SECRET is pre-generated).
3. Backend: `cd backend && npm install && npm run seed && npm run dev` → http://localhost:5000/api/v1/health
4. Frontend: `cd frontend && npm install && npm run dev` → http://localhost:5173
Demo users (after seed): rahim@example.com, karim@example.com, nusrat@example.com / `password123`.

## Frontend rules (`frontend/src`)
- React Router v7 (`createBrowserRouter`); routes in `routes/router.jsx`, paths in `constants/routes.js`. Editor route is lazy-loaded.
- **CSS Modules for every component/page** — `Name.module.css` next to `Name.jsx`. Use tokens from `styles/variables.css` (never raw hex in modules unless one-off).
- One folder per component/page: `Name/Name.jsx`, `Name/Name.module.css`, `Name/index.js`.
- `pages/` (Login, Register, Documents, Editor, NotFound) · `components/` · `layouts/AuthLayout`
- `services/*.service.js` — API calls only; `api.js` unwraps `{ data }` and rejects with `{ status, message, errors }`.
- `context/` AuthContext (JWT in localStorage), ToastContext · `hooks/` useDocuments, useDocument, useAutosave, useRichEditor, useDebounce
- Editor: TipTap, extensions in `hooks/useRichEditor.js`; custom ones in `utils/tiptap/` (FontSize, LineHeight, Indent, SearchReplace, Suggestion). Content saved as HTML.
- Editor page = Google-Docs layout: `EditorHeader` (title, save status, `MenuBar` File/Edit/View/Insert/Format/Tools built in `pages/Editor/Editor.jsx`, `AttachmentsButton`, Share) + `EditorToolbar` (full formatting + `ModeSelect`).
- Modes: editing / suggesting (insert/delete → `span.suggest-ins`/`suggest-del`, mark changes → `span.suggest-fmt[data-old]`, block changes → `data-suggest-old`; `SuggestionPopover` accepts/rejects one, Tools › all) / viewing (read-only).
- Export: txt/md/html in browser (`utils/export.js`), PDF = html2pdf.js download (`exportPdf`), Print = window.print (print CSS hides `.no-print`), DOCX via backend `GET /documents/:id/export?format=docx` (html-to-docx).
- When adding an editor mark/attribute, also extend the backend allowlist in `services/sanitize.service.js`, or it is stripped on save.

## Backend rules (`backend/src`)
- Flow: `routes → middlewares (auth, validate, loadDocument, upload) → controllers → services → repositories → Supabase`.
- `config/env.js` is the only place reading `process.env` (fails fast if Supabase/JWT vars missing). `config/supabase.js` = service-role client.
- **Service role bypasses RLS → every document access must go through `middlewares/loadDocument(minRole)` or `services/access.service`.** No access → 404 (never reveal existence).
- Roles: `owner` (documents.owner_id) > `editor` > `viewer` (document_shares.role).
- `repositories/` wrap queries with `utils/db.run` → Supabase errors mapped by `utils/mapSupabaseError`.
- `validators/` Joi; `errors/` AppError + subclasses; central `middlewares/errorHandler` (also maps multer/JWT errors).
- HTML content is sanitized on save/import (`services/sanitize.service.js` allowlist) — extend the allowlist if the editor gains new marks.
- Uploads: multer memory storage (`middlewares/upload.js`), import via `services/import.service.js` (.txt/.md/.docx), attachments in private Supabase Storage bucket `attachments`, downloads via 60s signed URLs.

## Realtime / collaboration (phase 2)
- Hocuspocus (Yjs) runs inside the Express process: `backend/src/collab/server.js`, WebSocket `ws://localhost:5000/collab` (attached in `server.js` on HTTP upgrade). Token = JSON `{ t: JWT, k?: linkKey }`; same access rules as REST (viewer → readOnly). Yjs state stored base64 in `documents.ydoc` (debounced 2s); auto version every 10 min (`version.service.autoSnapshot`).
- One Y.Doc per document; **each tab = XmlFragment `tab-<tabId>`**. Tab list/titles in `document_tabs`; `content_html` = HTML snapshot saved by the client that made the change (`PATCH /documents/:id/tabs/:tabId {content}`), used for exports/previews/versions. First open of a tab seeds the fragment from that HTML (Y.Map `seeded`).
- `collab/hub.js`: `notify(docId, {type})` → stateless message to every connected client (`tabs` | `comments` | `versions` | `access`) → frontend refetches (no polling).
- Roles: owner > editor > suggester > commenter > viewer (`access.service.RANK`, mirrored in frontend `constants/config.js` `atLeast`). Link sharing: `documents.link_access` + `link_token`, sent as `?key=` / header `X-Doc-Key` (`setDocKey`). `restrict_copy` blocks export (403) and download/print/copy UI for viewer/commenter. Suggester is limited to Suggesting mode client-side only.
- Comments: `comments` table + `Comment` mark (`span.comment-mark[data-comment-id]`, client-generated uuid). Versions: `document_versions` (ydoc + per-tab HTML snapshot); restore copies fragments into the live doc via `openDirectConnection`.
- Frontend: `hooks/useCollab` (provider, status, synced, peers), `useRichEditor({ ydoc, provider, field, me })` (StarterKit history off; Yjs undo), `TabsPanel`, `PresenceAvatars`, `CommentsPanel`, `VersionHistoryPanel`, Share v2 in `ShareModal`. `Suggestion` ignores remote (`ySyncPluginKey`) transactions and comment marks.

## Response shape
```json
{ "success": true, "statusCode": 200, "message": "...", "data": {} }
{ "success": false, "statusCode": 422, "message": "Validation failed", "errors": [{ "field": "email", "message": "..." }] }
```

## Adding a backend feature
validator → repository → service → controller → `routes/v1/x.routes.js` → register in `routes/v1/index.js`.

## Adding a page
`pages/X/{X.jsx, X.module.css, index.js}` → path in `constants/routes.js` → register in `routes/router.jsx`.
