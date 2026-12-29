import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedSession, normalizePhoneDigits } from "@/lib/security";

const assignSchema = z.object({
  phone: z.string().min(4).max(32),
  countryIso: z.string().length(2).default("IN"),
  role: z.enum(["MANAGER", "STAFF"]),
  postLabel: z.string().trim().min(2).max(40),
  permissions: z.record(z.string(), z.boolean()).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: businessId } = await context.params;
  const biz = await prisma.business.findUnique({ where: { id: businessId } });
  if (!biz || biz.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Only the business owner can assign staff or managers." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = assignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter valid phone, role, and post label." }, { status: 400 });
  }

  const normalizedPhone = normalizePhoneDigits(parsed.data.phone, parsed.data.countryIso);
  if (!normalizedPhone) {
    return NextResponse.json({ error: "Invalid mobile number for the selected country." }, { status: 400 });
  }

  const existingUser = await prisma.user.findUnique({ where: { phone: normalizedPhone } });
  const assignment = await prisma.roleAssignment.upsert({
    where: { businessId_phone: { businessId, phone: normalizedPhone } },
    update: {
      role: parsed.data.role,
      postLabel: parsed.data.postLabel,
      permissionsJson: JSON.stringify(parsed.data.permissions || { dashboard: true }),
      userId: existingUser?.id || null,
    },
    create: {
      businessId,
      phone: normalizedPhone,
      userId: existingUser?.id || null,
      role: parsed.data.role,
      postLabel: parsed.data.postLabel,
      permissionsJson: JSON.stringify(parsed.data.permissions || { dashboard: true }),
    },
  });

  return NextResponse.json({ assignment }, { status: 201 });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: businessId } = await context.params;
  const biz = await prisma.business.findUnique({ where: { id: businessId } });
  if (!biz || biz.ownerId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const roleId = new URL(req.url).searchParams.get("roleId");
  if (!roleId) return NextResponse.json({ error: "roleId required" }, { status: 400 });

  await prisma.roleAssignment.deleteMany({
    where: { id: roleId, businessId, role: { not: "OWNER" } },
  });

  return NextResponse.json({ ok: true });
}
