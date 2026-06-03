/**
 * Integration tests for DocFlow core logic
 *
 * Tests run against a real in-memory SQLite database via libSQL
 * to verify document CRUD, sharing model, and auth utilities.
 */

import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";

// ─── Test DB setup ──────────────────────────────────────────────────────────

let prisma: PrismaClient;

beforeAll(async () => {
  const adapter = new PrismaLibSql({ url: ":memory:" });
  prisma = new PrismaClient({ adapter });

  // Bootstrap schema in the in-memory DB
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
});

afterAll(() => prisma.$disconnect());

// ─── Password hashing ────────────────────────────────────────────────────────

describe("bcrypt password hashing", () => {
  it("hashes a password and verifies it correctly", async () => {
    const plain = "hunter2";
    const hash = await bcrypt.hash(plain, 10);
    expect(hash).not.toBe(plain);
    expect(await bcrypt.compare(plain, hash)).toBe(true);
  });

  it("rejects wrong password", async () => {
    const hash = await bcrypt.hash("correct", 10);
    expect(await bcrypt.compare("wrong", hash)).toBe(false);
  });

  it("two hashes of the same password are different (salting)", async () => {
    const h1 = await bcrypt.hash("same", 10);
    const h2 = await bcrypt.hash("same", 10);
    expect(h1).not.toBe(h2);
  });
});

// ─── User + Document CRUD ───────────────────────────────────────────────────

describe("User and Document CRUD", () => {
  let aliceId: string;
  let bobId: string;
  let docId: string;

  it("creates two users", async () => {
    const alice = await prisma.user.create({
      data: { id: "alice", email: "alice@test.com", password: "hashed", name: "Alice" },
    });
    const bob = await prisma.user.create({
      data: { id: "bob", email: "bob@test.com", password: "hashed", name: "Bob" },
    });
    aliceId = alice.id;
    bobId = bob.id;
    expect(alice.name).toBe("Alice");
    expect(bob.name).toBe("Bob");
  });

  it("rejects duplicate email", async () => {
    await expect(
      prisma.user.create({
        data: { id: "other", email: "alice@test.com", password: "x", name: "Impersonator" },
      })
    ).rejects.toThrow();
  });

  it("creates a document", async () => {
    const doc = await prisma.document.create({
      data: {
        id: "doc1",
        title: "Sprint Notes",
        content: '{"type":"doc","content":[]}',
        ownerId: aliceId,
      },
    });
    docId = doc.id;
    expect(doc.title).toBe("Sprint Notes");
    expect(doc.ownerId).toBe(aliceId);
  });

  it("updates the document title", async () => {
    const updated = await prisma.document.update({
      where: { id: docId },
      data: { title: "Sprint Notes (revised)" },
    });
    expect(updated.title).toBe("Sprint Notes (revised)");
  });

  it("lists owned documents for Alice", async () => {
    const docs = await prisma.document.findMany({ where: { ownerId: aliceId } });
    expect(docs).toHaveLength(1);
  });
});

// ─── Sharing model ──────────────────────────────────────────────────────────

describe("Document sharing", () => {
  it("shares the document with Bob", async () => {
    const share = await prisma.documentShare.create({
      data: {
        documentId: "doc1",
        sharedById: "alice",
        sharedWithId: "bob",
        permission: "edit",
      },
    });
    expect(share.permission).toBe("edit");
    expect(share.sharedWithId).toBe("bob");
  });

  it("finds the shared document in Bob's shared list", async () => {
    const shares = await prisma.documentShare.findMany({
      where: { sharedWithId: "bob" },
      include: { document: true },
    });
    expect(shares).toHaveLength(1);
    expect(shares[0].document.title).toBe("Sprint Notes (revised)");
  });

  it("Alice has no documents shared with her", async () => {
    const shares = await prisma.documentShare.findMany({
      where: { sharedWithId: "alice" },
    });
    expect(shares).toHaveLength(0);
  });

  it("prevents sharing the same document twice with the same user", async () => {
    await expect(
      prisma.documentShare.create({
        data: {
          documentId: "doc1",
          sharedById: "alice",
          sharedWithId: "bob",
          permission: "view",
        },
      })
    ).rejects.toThrow();
  });

  it("upsert updates permission instead of throwing", async () => {
    const updated = await prisma.documentShare.upsert({
      where: { documentId_sharedWithId: { documentId: "doc1", sharedWithId: "bob" } },
      update: { permission: "view" },
      create: {
        documentId: "doc1",
        sharedById: "alice",
        sharedWithId: "bob",
        permission: "view",
      },
    });
    expect(updated.permission).toBe("view");
  });

  it("deletes share and confirms removal", async () => {
    await prisma.documentShare.deleteMany({
      where: { documentId: "doc1", sharedWithId: "bob" },
    });
    const remaining = await prisma.documentShare.findMany({
      where: { documentId: "doc1" },
    });
    expect(remaining).toHaveLength(0);
  });

  it("cascade-deletes shares when the document is deleted", async () => {
    // Re-create a share first
    await prisma.documentShare.create({
      data: {
        documentId: "doc1",
        sharedById: "alice",
        sharedWithId: "bob",
        permission: "edit",
      },
    });
    await prisma.document.delete({ where: { id: "doc1" } });
    const orphans = await prisma.documentShare.findMany({
      where: { documentId: "doc1" },
    });
    expect(orphans).toHaveLength(0);
  });
});
