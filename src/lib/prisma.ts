import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient;
  prismaBootstrapped: boolean;
};

function getDbUrl(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  // Vercel and other serverless: use writable /tmp directory
  // Dev: use local file
  const isServerless = process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME;
  return isServerless ? "file:/tmp/docflow.db" : "file:dev.db";
}

function createPrismaClient(): PrismaClient {
  const adapter = new PrismaLibSql({ url: getDbUrl() });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// ─── Bootstrap: runs once per cold start ─────────────────────────────────────

let bootstrapped = globalForPrisma.prismaBootstrapped ?? false;

export async function ensureBootstrapped() {
  if (bootstrapped) return;
  bootstrapped = true;
  if (typeof globalThis !== "undefined") {
    globalForPrisma.prismaBootstrapped = true;
  }

  try {
    // Create schema if not present (handles both in-memory and fresh file DBs)
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "User" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "email" TEXT NOT NULL UNIQUE,
        "password" TEXT NOT NULL,
        "name" TEXT NOT NULL,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Document" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "content" TEXT NOT NULL DEFAULT '{}',
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "ownerId" TEXT NOT NULL,
        FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "DocumentShare" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "permission" TEXT NOT NULL DEFAULT 'edit',
        "documentId" TEXT NOT NULL,
        "sharedById" TEXT NOT NULL,
        "sharedWithId" TEXT NOT NULL,
        UNIQUE("documentId", "sharedWithId"),
        FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE,
        FOREIGN KEY ("sharedById") REFERENCES "User"("id"),
        FOREIGN KEY ("sharedWithId") REFERENCES "User"("id")
      )
    `);

    // Only seed if Alice doesn't already exist (idempotent)
    const existing = await prisma.user.findUnique({ where: { id: "alice-demo" } });
    if (existing) return;

    const [ap, bp] = await Promise.all([
      bcrypt.hash("password123", 10),
      bcrypt.hash("password123", 10),
    ]);

    await prisma.user.createMany({
      data: [
        { id: "alice-demo", email: "alice@docflow.demo", password: ap, name: "Alice Chen" },
        { id: "bob-demo", email: "bob@docflow.demo", password: bp, name: "Bob Smith" },
      ],
    });

    const roadmapContent = JSON.stringify({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Q3 Product Roadmap" }] },
        { type: "paragraph", content: [{ type: "text", text: "Key initiatives for Q3. Try editing this document!" }] },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Core Features" }] },
        { type: "bulletList", content: [
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Real-time collaboration engine" }] }] },
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Offline mode with sync-on-reconnect" }] }] },
        ]},
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Timeline" }] },
        { type: "orderedList", content: [
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "July:" }, { type: "text", text: " Design & API contracts" }] }] },
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "August:" }, { type: "text", text: " Development sprint" }] }] },
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "September:" }, { type: "text", text: " Public beta" }] }] },
        ]},
      ],
    });

    const notesContent = JSON.stringify({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Meeting Notes — June 2" }] },
        { type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "Attendees:" }, { type: "text", text: " Alice, Bob, Charlie" }] },
        { type: "bulletList", content: [
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Alice to share roadmap with stakeholders" }] }] },
          { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Bob to review API design by Friday" }] }] },
        ]},
        { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: '"Move fast and ship things that matter."' }] }] },
      ],
    });

    await prisma.document.create({
      data: { id: "doc-roadmap", title: "Q3 Product Roadmap", content: roadmapContent, ownerId: "alice-demo" },
    });
    await prisma.document.create({
      data: { id: "doc-notes", title: "Meeting Notes — June 2", content: notesContent, ownerId: "bob-demo" },
    });
    await prisma.documentShare.create({
      data: {
        documentId: "doc-roadmap",
        sharedById: "alice-demo",
        sharedWithId: "bob-demo",
        permission: "edit",
      },
    });
  } catch (err) {
    console.error("[docflow] bootstrap error:", err);
  }
}
