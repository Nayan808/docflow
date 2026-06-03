import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const MAX_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_TYPES = ["text/plain", "text/markdown", "text/x-markdown"];
const ALLOWED_EXTS = [".txt", ".md", ".markdown"];

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) return Response.json({ error: "No file provided" }, { status: 400 });

  const ext = "." + file.name.split(".").pop()?.toLowerCase();
  const isAllowedType = ALLOWED_TYPES.includes(file.type) || ALLOWED_EXTS.includes(ext);
  if (!isAllowedType) {
    return Response.json(
      { error: "Only .txt and .md files are supported" },
      { status: 415 }
    );
  }

  if (file.size > MAX_SIZE) {
    return Response.json({ error: "File too large (max 2 MB)" }, { status: 413 });
  }

  const text = await file.text();
  const title = file.name.replace(/\.(txt|md|markdown)$/i, "") || "Imported Document";

  // Convert plain text to a minimal Tiptap JSON doc
  const paragraphs = text
    .split(/\r?\n/)
    .map((line) => ({
      type: "paragraph",
      content: line ? [{ type: "text", text: line }] : undefined,
    }));

  const content = JSON.stringify({
    type: "doc",
    content: paragraphs.length ? paragraphs : [{ type: "paragraph" }],
  });

  const doc = await prisma.document.create({
    data: { title, content, ownerId: session.userId },
  });

  return Response.json(doc, { status: 201 });
}
