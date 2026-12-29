import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/security";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const assignments = await prisma.roleAssignment.findMany({
    where: {
      OR: [{ userId: session.user.id }, { phone: session.user.phone }],
    },
    include: {
      business: {
        include: {
          assignments: { orderBy: { createdAt: "asc" } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({
    user: {
      id: session.user.id,
      displayName: session.user.displayName,
      phone: session.user.phone,
      phoneMasked: `+${session.user.phone.slice(0, 2)}••••${session.user.phone.slice(-4)}`,
    },
    activeAssignmentId: session.activeAssignmentId || assignments[0]?.id || null,
    assignments,
  });
}
