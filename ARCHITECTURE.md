# Architecture

## Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Next.js 16 (App Router) | Full-stack in one repo; API routes + React in a single project |
| Rich text | Tiptap v3 | Headless, ProseMirror-based, excellent React integration |
| ORM | Prisma 7 + libSQL adapter | Type-safe queries; SQLite via libsql works without a server |
| Database | SQLite (file:./dev.db) | Zero config; easy to swap for Postgres in prod |
| Auth | JWT + httpOnly cookie | Stateless, simple; avoids a full session store |
| Styling | Tailwind CSS v4 | Rapid prototyping; utility-first keeps CSS overhead low |
| Testing | Jest + ts-jest + in-memory SQLite | Fast, deterministic; tests real Prisma queries |

## Key decisions

### Why Next.js 16 App Router?
Gives a single repo for both the API and the UI without a separate Express server. Route Handlers (route.ts files) are simple to reason about and co-locate with the feature they serve. The new `proxy.ts` (Next.js 16's replacement for `middleware.ts`) handles auth guarding at the edge.

### Why Tiptap?
Tiptap is the best open-source rich text editor for React: extensible, headless, and well-typed. It stores content as ProseMirror JSON, which is stored as a JSON string in SQLite — easy to serialize/deserialize without any schema changes when formatting evolves.

### Why SQLite for local, not Postgres?
SQLite requires no external service to run locally, which meets the "no paid external dependencies" constraint. For production, swapping to Postgres means changing one line in `prisma/schema.prisma` (provider) and one env var (DATABASE_URL). Prisma migrations are SQL-level so the schema transfers cleanly.

### Why JWT in httpOnly cookie instead of sessions?
Avoids needing Redis or a DB-backed session store. The token is self-contained (user ID + email + name) and has a 7-day TTL. The cookie is httpOnly so JavaScript can't read it, mitigating XSS. The proxy layer (edge runtime) reads the cookie directly, making auth checks fast.

### Why separate `src/lib/jwt.ts`?
`next/headers` (used for cookie I/O) doesn't run on the edge runtime. The Proxy (`proxy.ts`) runs on the edge, so it must only import token *verification* logic — no cookie writes. By splitting `jwt.ts` (pure jose, edge-safe) from `auth.ts` (uses `next/headers`), the proxy can safely import only `jwt.ts`.

## Data model

```
User ─┬─ owns ──► Document ─── shared via ──► DocumentShare ─── sharedWith ──► User
      └─ sharedBy ──────────────────────────────────────────────────────────────┘
```

- A `Document` belongs to exactly one `User` (owner).
- `DocumentShare` is a junction table linking `Document` to another `User`.
- Cascade delete on `Document` removes all its shares automatically.

## What was prioritized

1. **Editor quality** — A solid Tiptap integration with a useful toolbar beats having more half-baked features.
2. **Auth correctness** — httpOnly cookies, hashed passwords, JWT verification in the proxy.
3. **Sharing semantics** — Owned vs. shared distinction is clear in the UI; edit vs. view permissions work on the API.
4. **File import** — Deliberately scoped to .txt/.md (no heavy docx parsers), converting line-by-line to Tiptap paragraphs.

## What was intentionally left out

- **Real-time collaboration** — Would require WebSockets/CRDT (e.g., Yjs) — a significant scope addition.
- **Export (PDF/Markdown)** — Useful but not part of the core editing experience in scope.
- **Role-based permissions beyond edit/view** — The current model supports the asked-for sharing semantics without over-engineering ACL.
- **Attachment uploads** — Only content import (not arbitrary file attachments) was implemented given the time constraint.
- **Pagination** — Document lists are fetched all at once; fine for a demo but would need cursor pagination at scale.

## What I would build next (2–4 hours)

- Real-time presence indicators via Server-Sent Events or Partykit (read-only, not full CRDT)
- Export to Markdown (Tiptap has a markdown extension)
- Document version history (append-only content snapshots table)
- Search across document titles/content
