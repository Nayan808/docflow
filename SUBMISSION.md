# Submission

## What is included

| File / Folder | Description |
|---|---|
| `src/` | Full application source code |
| `prisma/` | Prisma schema, migrations, seed script |
| `README.md` | Local setup and run instructions |
| `ARCHITECTURE.md` | Architecture decisions and tradeoffs |
| `AI-WORKFLOW.md` | AI tool usage and verification notes |
| `SUBMISSION.md` | This file |

## What works end to end

- User registration and login (email + password, JWT in httpOnly cookie)
- Document creation, rename, and delete (owned documents)
- Rich text editing: bold, italic, underline, strikethrough, H1/H2/H3, paragraph, bullet list, numbered list, blockquote, inline code, code block, text alignment, undo/redo
- Autosave (1.2 s debounce, visual "Saved / Saving / Unsaved" indicator)
- File import: `.txt` and `.md` files are converted into new editable documents
- Sharing: share with another user by email, with "can edit" or "can view" permission, remove access
- Visual distinction: owned documents show a "Owner" badge; shared documents show "Shared by [Name]"
- Shared document editing: a "Shared" badge appears in the editor header; edit/view permission is enforced on the API
- Persistence: all data survives server restarts via SQLite
- 15 automated tests covering bcrypt, document CRUD, and sharing model

## What is incomplete or intentionally cut

| Feature | Status | Note |
|---|---|---|
| Real-time collaboration | Not built | Would require Yjs/CRDT + WebSockets; out of scope for timebox |
| `.docx` file import | Not built | Requires `mammoth` or `docx` parser; `.txt`/`.md` cover the core case |
| Export (PDF / Markdown) | Not built | Tiptap has a markdown extension; deferred |
| Document version history | Not built | Would add a `DocumentVersion` table; deferred |
| Pagination for document list | Not built | Fine at demo scale; would need cursor pagination for production |
| Commenting / suggestion mode | Not built | Stretch item |

## With another 2–4 hours I would build

1. **Real-time presence indicators** via Server-Sent Events (SSE) — show who else is in the document without full CRDT
2. **Export to Markdown** — Tiptap has `@tiptap/extension-markdown`; would take ~1 hour
3. **Document version history** — append-only `DocumentVersion` table, triggered on save, with a "History" sidebar
4. **Search** — full-text search across document titles/content using SQLite FTS5

## Demo credentials

```
alice@docflow.demo / password123
bob@docflow.demo   / password123
```

- Alice owns "Q3 Product Roadmap" (shared with Bob for editing)
- Bob owns "Meeting Notes"

## Live deployment

**URL:** https://docflow-iw3mpk6fj-nayan808s-projects.vercel.app

Deployed to Vercel via the Vercel GitHub integration (automatic deploy on push to `main`).

**Important note about the demo deployment:**
The live deployment uses SQLite in Vercel's `/tmp` directory (writable, per-function-instance). Demo accounts (`alice@docflow.demo`, `bob@docflow.demo`) are automatically seeded on each cold start, so the login flow always works. Documents created in the session may not persist across Vercel function cold starts, but the demo flow is stable within a warm session window.

To run with a persistent database: set `DATABASE_URL` to a Turso or Neon Postgres connection string in the Vercel environment settings.

## Walkthrough video

[Recording in progress — Loom link will be added here]
