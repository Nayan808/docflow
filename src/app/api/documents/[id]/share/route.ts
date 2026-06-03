import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/documents/[id]/share">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc || doc.ownerId !== session.userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const shares = await prisma.documentShare.findMany({
    where: { documentId: id },
    include: { sharedWith: { select: { id: true, name: true, email: true } } },
  });

  return Response.json(shares);
}

export async function POST(req: NextRequest, ctx: RouteContext<"/api/documents/[id]/share">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc || doc.ownerId !== session.userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { email, permission = "edit" } = await req.json();
  if (!email) return Response.json({ error: "Email required" }, { status: 400 });
  if (email === session.email) {
    return Response.json({ error: "Cannot share with yourself" }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { email } });
  if (!target) return Response.json({ error: "User not found" }, { status: 404 });

  const share = await prisma.documentShare.upsert({
    where: { documentId_sharedWithId: { documentId: id, sharedWithId: target.id } },
    update: { permission },
    create: { documentId: id, sharedById: session.userId, sharedWithId: target.id, permission },
    include: { sharedWith: { select: { id: true, name: true, email: true } } },
  });

  return Response.json(share, { status: 201 });
}

export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/documents/[id]/share">) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const { id } = await ctx.params;
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc || doc.ownerId !== session.userId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const { userId } = await req.json();
  await prisma.documentShare.deleteMany({
    where: { documentId: id, sharedWithId: userId },
  });

  return Response.json({ ok: true });
}
