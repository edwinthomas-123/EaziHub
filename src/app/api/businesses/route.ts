import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { capitalizeFirst, getAuthenticatedSession } from "@/lib/security";
import { BUSINESS_CATALOG } from "@/lib/catalog";

const createBizSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.string().min(2),
});

export async function POST(req: Request) {
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = createBizSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a business name and select a category." }, { status: 400 });
  }

  const validApp = BUSINESS_CATALOG.find((a) => a.id === parsed.data.category);
  if (!validApp) {
    return NextResponse.json({ error: "Invalid business category selected." }, { status: 400 });
  }

  const capitalizedName = capitalizeFirst(parsed.data.name);

  const result = await prisma.$transaction(async (tx) => {
    const biz = await tx.business.create({
      data: {
        ownerId: session.user.id,
        name: capitalizedName,
        category: validApp.id,
        phone: session.user.phone,
      },
    });
    const assignment = await tx.roleAssignment.create({
      data: {
        businessId: biz.id,
        phone: session.user.phone,
        userId: session.user.id,
        role: "OWNER",
        postLabel: "Owner",
        permissionsJson: JSON.stringify({ all: true }),
      },
    });
    await tx.session.update({
      where: { id: session.id },
      data: { activeAssignmentId: assignment.id },
    });
    return { business: biz, assignment };
  });

  return NextResponse.json(result, { status: 201 });
}
