# Document-System

A Google-Docs-style collaborative document editor.

- **Frontend:** React 18 + Vite + React Router 7, TipTap (ProseMirror) editor, CSS Modules
- **Backend:** Node.js + Express, Supabase (Postgres + Storage), own JWT auth
- **Realtime:** Hocuspocus + Yjs over WebSocket (same Express process, path `/collab`)

Live demo: see [`SUBMISSION.md`](SUBMISSION.md). Architecture: [`ARCHITECTURE.md`](ARCHITECTURE.md).

## Features

- Accounts (register / login), documents list with **All / Owned by me / Shared with me**
- Rich text: headings, fonts, sizes, bold/italic/underline/strike, colors, highlight, alignment, line spacing, indent, lists, checklists, links (with an open/edit/remove card), resizable images, find & replace, paint format, zoom
- Visual **page breaks** (Letter-size sheets) like Google Docs
- **Realtime collaboration:** live edits, colored cursors with names, presence avatars
- **Document tabs** in a left sidebar (add, rename, reorder, delete) — all synced live
- **Modes:** Editing / Suggesting (tracked insertions, deletions, formatting, paragraph changes with accept/reject) / Viewing
- **Comments** on selected text: threads, replies, resolve, live updates
- **Version history:** auto versions every 10 min, named versions, preview, restore
- **Sharing:** roles Owner > Editor > Suggester > Commenter > Viewer, "anyone with the link" access, ownership transfer, "restrict download/print/copy"
- **Upload:** import `.docx .txt .md .html` as a new document or into the current one; attach many file types (PDF, Office, images, audio/video, archives) as downloadable attachments
- **Export:** PDF, Word (.docx), Markdown, HTML, plain text — per tab or whole document; print

## Requirements

- Node.js 20+ (22 recommended) and npm
- A free [Supabase](https://supabase.com) project
- Docker (optional, for the container setup)

## Local setup

### 1. Database (Supabase)

In the Supabase dashboard → **SQL Editor**, run these two files once, in order:

1. [`backend/supabase/schema.sql`](backend/supabase/schema.sql)
2. [`backend/supabase/schema-v2.sql`](backend/supabase/schema-v2.sql)

They create the tables (users, documents, shares, tabs, comments, versions, attachments) and the private `attachments` storage bucket. The public `doc-images` bucket for in-page images is created automatically by the backend on first use.

### 2. Environment variables

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Fill in `backend/.env`:

| Variable | Value |
|---|---|
| `SUPABASE_URL` | Project Settings → API → Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Project Settings → API → `service_role` key (**secret, backend only**) |
| `JWT_SECRET` | any long random string, e.g. `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `CLIENT_URL` | `http://localhost:5173` (comma-separate several origins) |

`frontend/.env` already points to `http://localhost:5000/api/v1`.

### 3. Backend

```bash
cd backend
npm install
npm run seed      # demo users + sample documents
npm run dev       # http://localhost:5000  (health: /api/v1/health, realtime: ws://localhost:5000/collab)
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
```

### Demo accounts (after `npm run seed`)

| Email | Password |
|---|---|
| rahim@example.com | `password123` |
| karim@example.com | `password123` |
| nusrat@example.com | `password123` |

Tip for testing realtime alone: open `http://localhost:5173` as one user and `http://karim.localhost:5173` as another (different origin → separate login). Add that origin to `CLIENT_URL`.

## Run with Docker

```bash
cp .env.example .env          # fill SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, JWT_SECRET, CLIENT_URL
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
# open http://localhost:8080
```

- `backend` — Node 22, runs the API **and** the realtime WebSocket (internal only)
- `frontend` — nginx serving the built app; proxies `/api` and `/collab` (WebSocket) to `backend`, so everything is on one domain

**Deploying with Dokploy:** create a *Compose* app from this repo (`docker-compose.yml`), set the variables from `.env.example` in the Environment tab, attach your domain to the `frontend` service on port 80 with HTTPS. Do not deploy the backend to a serverless platform — realtime needs a long-running process for WebSockets.

## Scripts

| Where | Command | What |
|---|---|---|
| backend | `npm run dev` | API + realtime with auto-reload |
| backend | `npm start` | production start |
| backend | `npm run seed` | demo users and documents |
| backend | `npm run test:api` | end-to-end API test (needs the backend running and seeded) |
| backend | `npm run migrate:images [-- --dry-run]` | move old base64 images into Storage |
| frontend | `npm run dev` / `npm run build` / `npm run preview` | Vite |

## Project structure

```
backend/
  src/
    routes/v1/        HTTP routes
    middlewares/      auth, validate (Joi), loadDocument(minRole), upload (multer), errorHandler
    controllers/      request → service
    services/         business logic (access, sharing, tabs, comments, versions, import/export, sanitize, storage)
    repositories/     Supabase queries
    collab/           Hocuspocus server + broadcast hub
    validators/ errors/ utils/ config/
  supabase/           SQL schema
  scripts/            seed, API test, image migration
frontend/
  src/
    pages/            Login, Register, Documents, Editor, NotFound
    components/       one folder per component (Name.jsx + Name.module.css + index.js)
    hooks/            useCollab, useRichEditor, useDocument(s), useAutosave, useDebounce
    utils/tiptap/     custom editor extensions (Suggestion, Comment, Pagination, ResizableImage, …)
    services/         API calls
```

## Documentation

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — how the pieces fit together
- [`AI_WORKFLOW.md`](AI_WORKFLOW.md) — how AI was used to build this
- [`SUBMISSION.md`](SUBMISSION.md) — what is included, live URL, video
- [`CLAUDE.md`](CLAUDE.md) — coding conventions for contributors and AI agents
- [`docs/PLAN.md`](docs/PLAN.md) — the original phase-1 plan (kept for history; the stack later moved from MongoDB to Supabase)
