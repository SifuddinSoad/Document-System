# AI Workflow Note

This project was built with **Claude Code**, an AI coding agent running in the Claude desktop app, working directly in the repository. I directed the work as the product owner. The agent planned, wrote code, ran it, tested it in a browser, and fixed what broke.

## How the work was organised

1. **Design before code.** For each phase the agent first produced clickable screen designs on a design canvas: login, document list, upload, editor, share dialog, and later collaboration, comments, history and Share v2. It then wrote a written plan (`docs/PLAN.md`, plus a plan document for phase 2). I approved both before any code was written.
2. **Decisions stayed with me.** Where there was a real choice, the agent asked instead of guessing. Examples:
   - Database: MongoDB or Supabase. I chose Supabase.
   - Realtime: Hocuspocus + Yjs, Liveblocks, or polling. I chose Hocuspocus + Yjs.
   - Tabs: inside one document, or separate documents. I chose tabs inside one document, in the left sidebar.
   - Extra roles: I chose Commenter, Suggester, link sharing, and owner transfer with copy restrictions.
3. **Conventions in a file.** `CLAUDE.md` records the architecture rules: layered backend, CSS Modules, one folder per component, the access-check rule, and the sanitizer allowlist. Every later change follows it, and the agent updated it whenever the architecture changed.
4. **Small iterations from real use.** I used the app and sent screenshots of problems. The agent reproduced each one, found the cause, fixed it and re-tested. Examples:
   - empty space beside the tabs panel
   - an attachment that could not be placed in the page
   - link-shared documents returning "not found"
   - Enter not creating a new page
   - links that could not be clicked
5. **A running work log.** After every task the agent appended a dated entry: what changed, which files, and any gotchas. A new session can continue without re-explaining.

## How the AI verified its own work

- **API tests:** `backend/scripts/api-test.mjs` runs 44 end-to-end checks against the running API, including the roles matrix (allowed / 403 / 404), link keys, restrict-copy, tabs, comments, versions, restore and ownership transfer.
- **Browser tests:** the agent drove a real browser pane, clicking, typing, dragging and taking screenshots. For realtime it opened two origins (`localhost` and `karim.localhost`) as two users and confirmed:
  - live text and cursors
  - presence
  - live tabs and comments
  - version restore for both users
  - a role change taking effect live
- **Measuring, not guessing:** for performance bugs the agent measured before fixing. Examples:
  - **Saving:** each save took 5–8 s, caused by multi-MB base64 images. Images now upload to Storage and saving is instant.
  - **Sanitizing:** a large document took 5 s to sanitize, now 13 ms.
  - **API calls:** about 1.4 s per call, cut to 0.3–0.6 s by removing extra database round trips.
- **Builds:** `vite build` after every frontend change. The Docker images were built and run locally, then checked: health endpoint, SPA deep links, WebSocket upgrade (101), and an editor save.

## Examples of bugs the AI found and fixed

- **Lost content on open.** A Yjs seeding race filled the document before the editor was bound to it, so the first content was lost. It now seeds only once the binding is confirmed.
- **Link shares returning 404.** React StrictMode's unmount and remount removed the link-key header after the first request. The key is now set again in an effect.
- **Crash after joining blocks.** Resolving suggestions after a block join went out of range. Block suggestions are now resolved last.
- **Undo crash.** Undo failed before the Yjs document existed. History is now disabled only once the Yjs document is present.
- **Pages never breaking in a background tab.** Pagination measured with `requestAnimationFrame`, which is paused in background tabs. It now uses a debounced timer.

## Where human judgement mattered

- **Scope and priority:** which Google Docs features mattered, and when to stop. For example, I removed the Tools menu.
- **Deployment target.** The agent explained that Vercel serverless cannot host WebSockets. I chose a VPS with Docker and Dokploy, and the agent wrote the Dockerfiles and compose file.
- **Secrets.** I put the Supabase keys into `.env` myself. The agent kept them out of git (`.gitignore`, `.env.example` files, and a secret scan before each commit) and recommended rotating a key that had been pasted in chat.

## Takeaways

- Short, concrete feedback worked best: a screenshot plus one sentence.
- Asking the AI to prove a fix, with a test, a measurement or a screenshot, caught real issues that "looks done" would have missed.
- Keeping conventions in `CLAUDE.md` kept 250+ files consistent across many sessions.
