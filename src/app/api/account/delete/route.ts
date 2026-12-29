import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, getAuthenticatedSession } from "@/lib/security";

/** Privacy / data-deletion endpoint deleting user, sessions, owned businesses, and challenges */
export async function POST() {
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.$transaction(async (tx) => {
    await tx.verificationChallenge.deleteMany({ where: { phone: session.user.phone } });
    await tx.user.delete({ where: { id: session.user.id } });
  });

  const res = NextResponse.json({ ok: true, deleted: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
