# Doc System — Implementation Plan

Google-Docs-er moto web app. Design reference: https://claude.ai/artifact/QYnnKcV1uFUSGigm4jXfsP

## Tech decisions

| Area | Choice | Keno |
|---|---|---|
| Frontend | React 18 + Vite + React Router v6 + CSS Modules | Already scaffolded |
| Rich-text editor | **TipTap** (ProseMirror) | B/I/U, headings, lists built-in; content JSON/HTML hisebe save hoy |
| HTTP | axios (`services/api.js`) + JWT interceptor | |
| State | AuthContext + per-page hooks | Redux lagbe na |
| Backend | Express (layered: routes → validate → controller → service → model) | Already scaffolded |
| Database | **MongoDB + Mongoose** | Document-shaped data, TipTap JSON direct store kora jay |
| Auth | JWT (access token) + bcrypt password hash | Simple, stateless |
| Upload | **multer** (disk, `uploads/`) + **mammoth** (.docx → HTML) + **marked** (.md → HTML) | |
| Validation | Joi (already) | |

---

## Backend plan

### Data models (`src/models/`)
- **User**: `name`, `email` (unique), `passwordHash`, timestamps
- **Document**: `title` (default "Untitled document"), `content` (HTML string), `owner` → User, `collaborators: [{ user → User, role: 'editor' | 'viewer' }]`, timestamps
- **Attachment**: `document` → Document, `uploadedBy` → User, `originalName`, `mimeType`, `size`, `path`, timestamps

### Access rules (`src/services/access.service.js`)
- `owner` → sob kichu (edit, rename, share, delete)
- `editor` → content/title edit, attachment add
- `viewer` → shudhu read
- Onno keu → 404 (document er existence leak hobe na)

### API (`/api/v1`)
| Method | Route | Kaj | Access |
|---|---|---|---|
| POST | `/auth/register` | Sign up | public |
| POST | `/auth/login` | JWT return | public |
| GET | `/auth/me` | Current user | auth |
| GET | `/documents?filter=all\|owned\|shared` | List | auth |
| POST | `/documents` | Blank doc create | auth |
| GET | `/documents/:id` | Open doc | viewer+ |
| PATCH | `/documents/:id` | Rename / save content | editor+ |
| DELETE | `/documents/:id` | Delete | owner |
| POST | `/documents/import` | File (.txt/.md/.docx) → new doc | auth |
| GET | `/documents/:id/attachments` | List attachments | viewer+ |
| POST | `/documents/:id/attachments` | Attach file | editor+ |
| GET | `/attachments/:id/download` | Download | viewer+ |
| GET | `/documents/:id/shares` | People with access | viewer+ |
| POST | `/documents/:id/shares` | Grant access by email + role | owner |
| PATCH | `/documents/:id/shares/:userId` | Change role | owner |
| DELETE | `/documents/:id/shares/:userId` | Remove access | owner |

### New files
- `config/db.js` (Mongo connect), `config/env.js` e `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `UPLOAD_DIR`, `MAX_UPLOAD_MB`
- `models/` User, Document, Attachment
- `middlewares/auth.js` (JWT verify → `req.user`), `middlewares/upload.js` (multer: type + size limit), `middlewares/loadDocument.js` (doc fetch + role check)
- `validators/` auth, document, share
- `services/` auth, document, share, attachment, import (txt/md/docx → HTML), access
- `controllers/` + `routes/v1/` auth, document, share, attachment
- `scripts/seed.js` — demo users (Rahim, Karim) + sample docs, share demo-r jonno
- Error: Mongo duplicate key → 409, CastError → 400, multer error → 400, JWT error → 401 (central `errorHandler` e map)

### Backend steps
1. Mongo + env config, `db.js`, server startup e connect
2. User model + auth (register/login/me) + `auth` middleware
3. Document model + CRUD + owned/shared filter
4. Sharing endpoints + access service
5. Upload: import-as-new-doc + attachments + download
6. Seed script, error mapping, manual curl test

---

## Frontend plan

### Pages (`src/pages/`, protita folder e `.jsx` + `.module.css` + `index.js`)
| Page | Route | Design screen |
|---|---|---|
| Login | `/login` | 1 · Sign in |
| Register | `/register` | (Login er variant) |
| Documents | `/` | 2 · Documents |
| Editor | `/documents/:id` | 4 · Editor |
| NotFound | `*` | — |

### Components (`src/components/`)
- `AppHeader` — logo, search, user avatar/menu (logout)
- `DocumentList`, `DocumentRow` (Shared badge), `FilterTabs` (All / Owned / Shared)
- `NewDocCard`, `UploadCard`
- `Modal` (generic), `UploadModal` (dropzone + "new doc" / "attach" option), `ShareModal` (invite, role, remove)
- `EditorToolbar` (style select, B/I/U, lists, attach), `RichTextEditor` (TipTap wrapper)
- `TitleInput` (inline rename), `SaveStatus` (Saving… / Saved)
- `AttachmentsPanel`, `DetailsPanel`
- `Button`, `Input`, `Avatar`, `Spinner`, `EmptyState`
- `ProtectedRoute` — login na thakle `/login` e redirect

### Services & state
- `services/api.js` — token header interceptor, 401 → logout
- `services/auth.service.js`, `document.service.js`, `share.service.js`, `attachment.service.js`
- `context/AuthContext.jsx` — user + token (localStorage), login/logout
- `hooks/useDocuments(filter)`, `useDocument(id)`, `useAutosave(value, delay=1000)` (debounced PATCH)
- `styles/variables.css` — design tokens (colors, radius, font Inter) design theke

### Frontend steps
1. Design tokens + base components (Button, Input, Modal, Avatar)
2. AuthContext + Login/Register + ProtectedRoute + router update
3. Documents page: list, filter tabs, create blank doc
4. Editor page: TipTap + toolbar, title rename, autosave, reopen
5. UploadModal: import new doc + attach to doc, AttachmentsPanel
6. ShareModal: invite/role/remove, owned vs shared distinction
7. Polish: loading/empty/error states, responsive

---

## Order of work
Backend step 1–3 → Frontend step 1–4 (end-to-end create/edit/save) → Backend 4–5 → Frontend 5–6 → seed + polish.

## Done criteria
- Refresh korleo document ar formatting thake
- Rahim share korle Karim login kore "Shared with me" te dekhe; viewer edit korte pare na
- .txt/.md/.docx upload → editable doc; attachment download hoy
