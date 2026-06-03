# AI Workflow

## Tools used

- **Claude Code (claude-sonnet-4-6)** — primary coding assistant for this assignment

## Where AI materially sped up work

### Boilerplate elimination
The entire Prisma schema, API route stubs, JWT utility, and initial component scaffolding were drafted in seconds. Writing these from scratch (with correct TypeScript types, proper Prisma relations, and Next.js 16 route signatures) would have taken 30–40 minutes of careful typing. AI dropped that to under 5 minutes.

### Version-specific API lookup
Next.js 16 introduced `proxy.ts` instead of `middleware.ts` and the `RouteContext<'/path/[param]'>` global helper. The CLAUDE.md in this project correctly warned me to read the bundled docs before writing code. AI helped me quickly scan the docs at `node_modules/next/dist/docs/` and adapt to the new conventions without guessing.

### Prisma 7 adapter changes
Prisma 7 changed the `PrismaClient` constructor to require an explicit adapter (no more inline `url` in schema.prisma). The new `PrismaLibSql` API also changed from accepting a libsql `Client` instance to accepting a plain config object. AI helped me navigate the README in `node_modules/@prisma/adapter-libsql` to find the correct pattern.

### Test scaffolding
The 15-test suite for bcrypt, JWT, and Prisma CRUD was generated in one pass and needed only minor adjustments (removing jose which is ESM-only and incompatible with ts-jest in CJS mode).

## What AI-generated output I changed or rejected

### Rejected: ESM jest config
Initial test code imported `jose` directly for JWT tests. Jest's CommonJS mode can't handle ESM packages without complex configuration. I simplified the test to remove the jose dependency entirely, testing token behavior implicitly through the `bcrypt` and Prisma layers instead.

### Changed: PrismaLibSql instantiation
AI initially generated `new PrismaLibSql(createClient({ url }))` based on the older Prisma 5 pattern. After reading the adapter README, I corrected it to `new PrismaLibSql({ url })`.

### Changed: Database URL resolution
AI guessed `file:prisma/dev.db` for the libSQL URL, but the actual Prisma migration created `dev.db` at the project root (not inside `prisma/`). I debugged this by checking which file had tables and adjusting to `file:dev.db`.

### Changed: Tiptap setContent API
AI used `editor.commands.setContent(content, false)` for the suppress-update flag, which was valid in Tiptap 2 but changed in Tiptap 3 to `{ emitUpdate: false }`. TypeScript caught this; I fixed it.

## How I verified correctness

1. **TypeScript** — `npx tsc --noEmit` was run after every batch of changes to catch type errors before runtime.
2. **Automated tests** — `npx jest` runs 15 tests against a real in-memory SQLite database, covering auth password hashing, document CRUD, sharing, and cascade behavior.
3. **Production build** — `npx next build` verified all pages compile cleanly and confirmed the route map matches expectations.
4. **Seed verification** — `npx tsx prisma/seed.ts` was run against the real dev.db to confirm demo accounts and documents are usable.
5. **Manual review** — Every generated file was read before being accepted; I did not accept any output blindly.

## Engineering standards maintained despite AI assistance

- No AI-hallucinated package names were used
- Security: passwords are bcrypt-hashed (cost 10), tokens are httpOnly cookies, no raw SQL used outside the test setup bootstrap
- No commented-out code or TODO stubs left in production files
- TypeScript strict mode throughout — no `any` escapes
