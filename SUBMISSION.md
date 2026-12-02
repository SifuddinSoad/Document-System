# Submission

**Project:** Document-System, a Google-Docs-style collaborative editor
**Repository:** https://github.com/SifuddinSoad/Document-System

## Live product

**URL:** https://document-systemfrontend.sadaqabazaar.com

Test accounts (password for all: `password123`):

| Email | Use it to |
|---|---|
| rahim@example.com | owner of the sample documents |
| karim@example.com | a second user, to test sharing and realtime |
| nusrat@example.com | a third user, to test roles |

Quick test path:
1. Log in as Rahim and create a document.
2. Click **Share** and add karim@example.com as Editor.
3. Log in as Karim in another browser or a private window.
4. Open the document in both windows. Edits and cursors appear live, and tabs, comments and version history update for both users.

## Walkthrough video

See [`VIDEO_URL.txt`](VIDEO_URL.txt).

## What is included

| Item | Location |
|---|---|
| Local setup and run instructions | [`README.md`](README.md) |
| Architecture note | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| AI workflow note | [`AI_WORKFLOW.md`](AI_WORKFLOW.md) |
| This file | [`SUBMISSION.md`](SUBMISSION.md) |
| Walkthrough video URL | [`VIDEO_URL.txt`](VIDEO_URL.txt) |
| Frontend source (React + Vite + TipTap) | [`frontend/`](frontend/) |
| Backend source (Express + Supabase + Hocuspocus/Yjs) | [`backend/`](backend/) |
| Database schema (run once in Supabase) | [`backend/supabase/schema.sql`](backend/supabase/schema.sql), [`backend/supabase/schema-v2.sql`](backend/supabase/schema-v2.sql) |
| Seed data (demo users and documents) | [`backend/scripts/seed.js`](backend/scripts/seed.js) |
| End-to-end API test (44 checks) | [`backend/scripts/api-test.mjs`](backend/scripts/api-test.mjs), run with `npm run test:api` |
| Image migration utility | [`backend/scripts/migrate-images.js`](backend/scripts/migrate-images.js) |
| Docker / Dokploy deployment | [`docker-compose.yml`](docker-compose.yml), [`docker-compose.local.yml`](docker-compose.local.yml), [`backend/Dockerfile`](backend/Dockerfile), [`frontend/Dockerfile`](frontend/Dockerfile), [`frontend/nginx.conf`](frontend/nginx.conf) |
| Environment templates (no secrets) | [`.env.example`](.env.example), [`backend/.env.example`](backend/.env.example), [`frontend/.env.example`](frontend/.env.example) |
| Coding conventions for contributors and AI agents | [`CLAUDE.md`](CLAUDE.md) |
| Original phase-1 plan (historical) | [`docs/PLAN.md`](docs/PLAN.md) |

## Features delivered

- Auth: register, login, JWT. Document list filtered by All, Owned and Shared.
- Create, rename, edit and auto-save documents, with a rich text toolbar like Google Docs.
- Realtime collaboration: live edits, named cursors, presence.
- Document tabs, comments with threads, version history with restore.
- Suggesting mode with accept and reject. Viewing mode.
- Roles: owner, editor, suggester, commenter, viewer. Link sharing, ownership transfer, restrict download/print/copy.
- File upload: import `.docx .txt .md .html` as editable content; attach many file types.
- Images in the page: upload, insert from attachments, resize.
- Export to PDF, DOCX, Markdown, HTML and TXT. Print. Visual page breaks.

## Not included / known limits

- Secrets (`.env` files) are not in the repository. Use the `.env.example` templates.
- Suggester restrictions are enforced in the client only. See ARCHITECTURE.md, "Trade-offs and limits".
- The backend runs as a single instance (realtime state lives in one process).
