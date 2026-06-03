import { PrismaClient } from "@prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import bcrypt from "bcryptjs";

const adapter = new PrismaLibSql({ url: "file:dev.db" });
const prisma = new PrismaClient({ adapter });

async function main() {
  const alicePassword = await bcrypt.hash("password123", 10);
  const bobPassword = await bcrypt.hash("password123", 10);

  const alice = await prisma.user.upsert({
    where: { email: "alice@docflow.demo" },
    update: {},
    create: { name: "Alice Chen", email: "alice@docflow.demo", password: alicePassword },
  });

  const bob = await prisma.user.upsert({
    where: { email: "bob@docflow.demo" },
    update: {},
    create: { name: "Bob Smith", email: "bob@docflow.demo", password: bobPassword },
  });

  const doc1 = await prisma.document.upsert({
    where: { id: "demo-doc-1" },
    update: {},
    create: {
      id: "demo-doc-1",
      title: "Q3 Product Roadmap",
      content: JSON.stringify({
        type: "doc",
        content: [
          { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Q3 Product Roadmap" }] },
          { type: "paragraph", content: [{ type: "text", text: "This document outlines the key initiatives planned for Q3." }] },
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Core Features" }] },
          { type: "bulletList", content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Real-time collaboration engine" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Offline mode with sync-on-reconnect" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Mobile application (iOS + Android)" }] }] },
          ]},
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Timeline" }] },
          { type: "orderedList", content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "July:" }, { type: "text", text: " Design finalization and API contracts" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "August:" }, { type: "text", text: " Development sprint and internal testing" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "September:" }, { type: "text", text: " Public beta launch" }] }] },
          ]},
        ],
      }),
      ownerId: alice.id,
    },
  });

  const doc2 = await prisma.document.upsert({
    where: { id: "demo-doc-2" },
    update: {},
    create: {
      id: "demo-doc-2",
      title: "Meeting Notes — June 2",
      content: JSON.stringify({
        type: "doc",
        content: [
          { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Meeting Notes — June 2" }] },
          { type: "paragraph", content: [{ type: "text", marks: [{ type: "bold" }], text: "Attendees:" }, { type: "text", text: " Alice, Bob, Charlie" }] },
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Action Items" }] },
          { type: "bulletList", content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Alice to share roadmap document with stakeholders" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Bob to review the API design by Friday" }] }] },
          ]},
          { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: "\"Move fast and ship things that matter.\"" }] }] },
        ],
      }),
      ownerId: bob.id,
    },
  });

  // Share doc1 with Bob
  await prisma.documentShare.upsert({
    where: { documentId_sharedWithId: { documentId: doc1.id, sharedWithId: bob.id } },
    update: {},
    create: {
      documentId: doc1.id,
      sharedById: alice.id,
      sharedWithId: bob.id,
      permission: "edit",
    },
  });

  console.log("Seed complete:");
  console.log("  alice@docflow.demo / password123");
  console.log("  bob@docflow.demo   / password123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
