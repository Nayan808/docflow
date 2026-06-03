import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const [owned, shared] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: session.userId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, createdAt: true, updatedAt: true, ownerId: true },
    }),
    prisma.documentShare.findMany({
      where: { sharedWithId: session.userId },
      include: {
        document: {
          select: { id: true, title: true, createdAt: true, updatedAt: true, ownerId: true },
        },
        sharedBy: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return Response.json({
    owned,
    shared: shared.map((s) => ({ ...s.document, sharedBy: s.sharedBy, permission: s.permission })),
  });
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthenticated" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const title = body.title || "Untitled Document";
  const content = body.content || '{"type":"doc","content":[{"type":"paragraph"}]}';

  const doc = await prisma.document.create({
    data: { title, content, ownerId: session.userId },
  });

  return Response.json(doc, { status: 201 });
}
