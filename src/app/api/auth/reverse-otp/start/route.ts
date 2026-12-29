import crypto from "crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  BINDING_COOKIE,
  getTrustedClientIpHash,
  getWhatsAppConfig,
  normalizePhoneDigits,
  sha256Hex,
  shouldUseSecureCookie,
} from "@/lib/security";

const startSchema = z.object({
  phone: z.string().min(4).max(32),
  countryIso: z.string().length(2).optional(),
});

const WINDOW_SECONDS = 3600;
const MAX_PER_PHONE = 5;
const MAX_PER_IP = 30;
const MAX_PER_SESSION = 10;
const CHALLENGE_TTL_SECONDS = 600;

export async function POST(req: Request) {
  try {
    const cfg = getWhatsAppConfig();
    if (!cfg.businessNumber || !cfg.phoneNumberId || !cfg.appSecret || !cfg.verifyToken) {
      return NextResponse.json({ error: "WhatsApp verification service is not configured." }, { status: 503 });
    }

    const body = await req.json().catch(() => null);
    const parsed = startSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter a valid phone number with country code." }, { status: 400 });
    }

    const phone = normalizePhoneDigits(parsed.data.phone, parsed.data.countryIso);
    if (!phone) {
      return NextResponse.json(
        { error: "Invalid phone number for the selected country. Please check and try again." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    let rawBinding = cookieStore.get(BINDING_COOKIE)?.value;
    let isNewBinding = false;
    if (!rawBinding || rawBinding.length < 32) {
      rawBinding = crypto.randomBytes(32).toString("base64url");
      isNewBinding = true;
    }

    const sessionBinding = sha256Hex(rawBinding);
    const ipHash = getTrustedClientIpHash(req);
    const now = Math.floor(Date.now() / 1000);
    const since = now - WINDOW_SECONDS;

    const id = crypto.randomBytes(16).toString("hex");
    const code = crypto.randomBytes(16).toString("hex"); // 128-bit single-use random hex (32 chars)
    const pollToken = crypto.randomBytes(32).toString("base64url");

    try {
      await prisma.$transaction(async (tx) => {
        const [phoneCount, ipCount, sessionCount] = await Promise.all([
          tx.verificationChallenge.count({ where: { phone, createdAt: { gt: since } } }),
          tx.verificationChallenge.count({ where: { ipHash, createdAt: { gt: since } } }),
          tx.verificationChallenge.count({ where: { sessionBinding, createdAt: { gt: since } } }),
        ]);

        if (phoneCount >= MAX_PER_PHONE || ipCount >= MAX_PER_IP || sessionCount >= MAX_PER_SESSION) {
          throw new Error("RATE_LIMITED");
        }

        await tx.verificationChallenge.create({
          data: {
            id,
            sessionBinding,
            phone,
            codeHash: sha256Hex(code),
            pollHash: sha256Hex(pollToken),
            ipHash,
            createdAt: now,
            expiresAt: now + CHALLENGE_TTL_SECONDS,
          },
        });
      });
    } catch (e) {
      if (e instanceof Error && e.message === "RATE_LIMITED") {
        return NextResponse.json(
          { error: "Too many verification attempts. Please wait and try again later." },
          { status: 429, headers: { "Cache-Control": "no-store" } }
        );
      }
      throw e;
    }

    // URL-encoded wa.me link — user presses Send. Zero outbound OTP or auto-reply!
    const url = `https://wa.me/${cfg.businessNumber}?text=${encodeURIComponent(`VERIFY ${code}`)}`;

    const res = NextResponse.json(
      { id, poll_token: pollToken, url, expires_in: CHALLENGE_TTL_SECONDS },
      { headers: { "Cache-Control": "no-store" } }
    );

    if (isNewBinding) {
      res.cookies.set(BINDING_COOKIE, rawBinding, {
        httpOnly: true,
        sameSite: "lax",
        secure: shouldUseSecureCookie(req),
        path: "/",
        maxAge: CHALLENGE_TTL_SECONDS * 2,
      });
    }

    return res;
  } catch (err) {
    console.error("reverse-otp/start error");
    return NextResponse.json({ error: "Could not start verification." }, { status: 500 });
  }
}
