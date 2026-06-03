import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function getAccessibleDoc(docId: string, userId: string) {
  const doc = await prisma.document.findUnique({ where: { id: docId } });
  if (!doc) return null;
  if (doc.ownerId === userId) return { doc, canEdit: true };

  const share = await prisma.documentShare.findUnique({
    where: { documentId_sharedWithId: { documentId: docId, sharedWithId: userId } },
  });
  if (!share) return null;
  return { doc, canEdit: share.permission === "edit" };
}

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/documents/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  const result = await getAccessibleDoc(id, session.userId);
  if (!result) return Response.json({ error: "Not found" }, { status: 404 });

  const isOwner = result.doc.ownerId === session.userId;
  return Response.json({ ...result.doc, isOwner, canEdit: result.canEdit });
}

export async function PUT(req: NextRequest, ctx: RouteContext<"/api/documents/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  const result = await getAccessibleDoc(id, session.userId);
  if (!result) return Response.json({ error: "Not found" }, { status: 404 });
  if (!result.canEdit) return Response.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const updated = await prisma.document.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.content !== undefined && { content: body.content }),
    },
  });

  return Response.json(updated);
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/documents/[id]">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return Response.json({ error: "Not found" }, { status: 404 });
  if (doc.ownerId !== session.userId) return Response.json({ error: "Forbidden" }, { status: 403 });

  await prisma.document.delete({ where: { id } });
  return Response.json({ ok: true });
}
