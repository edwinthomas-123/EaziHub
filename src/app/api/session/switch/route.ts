import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedSession } from "@/lib/security";

const switchSchema = z.object({ assignmentId: z.string().min(1) });

export async function POST(req: Request) {
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = switchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid assignmentId" }, { status: 400 });

  const match = await prisma.roleAssignment.findFirst({
    where: {
      id: parsed.data.assignmentId,
      OR: [{ userId: session.user.id }, { phone: session.user.phone }],
    },
  });
  if (!match) return NextResponse.json({ error: "Post not assigned to your account." }, { status: 403 });

  await prisma.session.update({
    where: { id: session.id },
    data: { activeAssignmentId: match.id },
  });

  return NextResponse.json({ ok: true, activeAssignmentId: match.id });
}
