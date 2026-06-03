# DocFlow

A lightweight collaborative document editor built with Next.js 16, Tiptap, Prisma, and SQLite.

## Features

- **Rich text editing** — Bold, italic, underline, strikethrough, headings (H1–H3), bullet & numbered lists, blockquotes, code blocks, text alignment, undo/redo
- **Autosave** — Changes are saved automatically 1.2 s after the last keystroke
- **File import** — Upload `.txt` or `.md` files to create new editable documents
- **Sharing** — Share a document with another user by email; grant "can edit" or "can view" permission; see a distinct "Shared" badge on borrowed docs
- **Persistence** — SQLite database via Prisma + libSQL; survives server restarts
- **Auth** — Email + password with JWT stored in an httpOnly cookie; route-level guard via Next.js 16 Proxy

## Demo accounts

| Email | Password |
|---|---|
| alice@docflow.demo | password123 |
| bob@docflow.demo | password123 |

Alice owns "Q3 Product Roadmap" and has shared it with Bob. Bob owns "Meeting Notes".

## Local setup

### Prerequisites

- Node.js 20.9+ (`node -v`)
- npm 9+

### Steps

```bash
# 1. Clone and install
git clone <repo-url> docflow && cd docflow
npm install

# 2. Create environment file
cp .env.example .env          # edit JWT_SECRET to a long random string

# 3. Run database migrations
npx prisma migrate dev

# 4. Seed demo accounts
npm run db:seed

# 5. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### .env.example

```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="replace-with-a-long-random-string"
```

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server (Turbopack) |
| `npm run build` | Production build |
| `npm run start` | Start production server |
| `npm run db:seed` | Seed demo users and documents |
| `npm run db:migrate` | Run pending migrations |
| `npm test` | Run test suite |

## Deployment (Railway)

1. Push repo to GitHub
2. Create a new Railway project → deploy from GitHub
3. Add `DATABASE_URL` and `JWT_SECRET` environment variables
4. Set start command: `npm run start`
5. Railway auto-runs `npm run build` on deploy

For a Postgres database on Railway, change `DATABASE_URL` to a Postgres connection string and update `prisma/schema.prisma` provider from `sqlite` to `postgresql`, then re-run `npx prisma migrate deploy`.

## Supported file upload types

Only `.txt` and `.md` (Markdown) files are supported for import, up to 2 MB. Each file is converted into a new editable document. `.docx` support is not included.

## Live demo

**URL:** https://docflow-iw3mpk6fj-nayan808s-projects.vercel.app

Demo accounts:
- `alice@docflow.demo` / `password123`
- `bob@docflow.demo` / `password123`

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md).

## AI workflow

See [AI-WORKFLOW.md](./AI-WORKFLOW.md).
