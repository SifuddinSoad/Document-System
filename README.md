# Document-System

Google-Docs-style document editor: React + Vite frontend, Express + Supabase backend, realtime collaboration with Hocuspocus/Yjs.

## Run
1. Supabase: run `backend/supabase/schema.sql`, then `backend/supabase/schema-v2.sql` in the SQL Editor.
2. Copy `backend/.env.example` → `backend/.env` and `frontend/.env.example` → `frontend/.env`, fill in Supabase URL, service role key and a JWT secret.
3. Backend: `cd backend && npm install && npm run seed && npm run dev` → http://localhost:5000/api/v1/health
4. Frontend: `cd frontend && npm install && npm run dev` → http://localhost:5173

Demo users (after seed): rahim@example.com, karim@example.com, nusrat@example.com / `password123`.

More detail: `CLAUDE.md` (architecture) and `docs/PLAN.md`.
