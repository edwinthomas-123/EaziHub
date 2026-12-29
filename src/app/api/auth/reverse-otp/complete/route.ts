import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  BINDING_COOKIE,
  SESSION_COOKIE,
  safeEqual,
  sha256Hex,
  shouldUseSecureCookie,
} from "@/lib/security";

const completeSchema = z.object({
  id: z.string().regex(/^[a-f0-9]{32}$/),
  poll_token: z.string().min(16),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid completion request." }, { status: 400 });
    }

    const cookieStore = await cookies();
    const rawBinding = cookieStore.get(BINDING_COOKIE)?.value;
    if (!rawBinding) {
      return NextResponse.json({ error: "Originating verification session missing." }, { status: 403 });
    }

    const sessionBinding = sha256Hex(rawBinding);
    const pollHash = sha256Hex(parsed.data.poll_token);
    const now = Math.floor(Date.now() / 1000);

    const outcome = await prisma.$transaction(async (tx) => {
      const ch = await tx.verificationChallenge.findUnique({ where: { id: parsed.data.id } });
      if (!ch || !safeEqual(ch.pollHash, pollHash) || !safeEqual(ch.sessionBinding, sessionBinding)) {
        return { error: "Verification challenge mismatch.", status: 403 as const };
      }
      if (ch.verifiedAt === null) {
        return { error: "Phone number has not been verified yet.", status: 409 as const };
      }
      if (ch.expiresAt <= now) {
        return { error: "Verification challenge expired.", status: 410 as const };
      }

      // Atomic one-time consumption so a challenge can never be replayed
      const consumed = await tx.verificationChallenge.updateMany({
        where: { id: ch.id, verifiedAt: { not: null }, consumedAt: null },
        data: { consumedAt: now },
      });
      if (consumed.count !== 1) {
        return { error: "Verification challenge already consumed.", status: 409 as const };
      }

      const user = await tx.user.upsert({
        where: { phone: ch.phone },
        update: { phoneVerifiedAt: new Date() },
        create: { phone: ch.phone, phoneVerifiedAt: new Date() },
      });

      // Link any pre-assigned staff/manager posts created by business owners for this phone
      await tx.roleAssignment.updateMany({
        where: { phone: ch.phone, userId: null },
        data: { userId: user.id },
      });

      const assignments = await tx.roleAssignment.findMany({
        where: { phone: ch.phone },
        include: { business: true },
        orderBy: { createdAt: "desc" },
      });

      const rawSessionToken = crypto.randomBytes(32).toString("base64url");
      await tx.session.create({
        data: {
          tokenHash: sha256Hex(rawSessionToken),
          userId: user.id,
          activeAssignmentId: assignments[0]?.id || null,
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      return { rawSessionToken, user, assignments, status: 200 as const };
    });

    if ("error" in outcome) {
      return NextResponse.json({ error: outcome.error }, { status: outcome.status });
    }

    const res = NextResponse.json(
      {
        user: {
          id: outcome.user.id,
          displayName: outcome.user.displayName,
          phoneMasked: `+${outcome.user.phone.slice(0, 2)}••••${outcome.user.phone.slice(-4)}`,
        },
        hasAssignments: outcome.assignments.length > 0,
        assignmentCount: outcome.assignments.length,
        redirectTo: outcome.assignments.length > 0 ? "/posts" : "/onboarding",
      },
      { headers: { "Cache-Control": "no-store" } }
    );

    res.cookies.set(SESSION_COOKIE, outcome.rawSessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: shouldUseSecureCookie(req),
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return res;
  } catch {
    console.error("reverse-otp/complete error");
    return NextResponse.json({ error: "Could not complete sign-in." }, { status: 500 });
  }
}
