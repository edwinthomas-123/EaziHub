import crypto from "crypto";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

export const SESSION_COOKIE = "eazihub_session";
export const BINDING_COOKIE = "eazihub_bind";

const DIGITS_ONLY = /^[1-9][0-9]{7,14}$/;
export const VERIFY_COMMAND_RE = /^VERIFY ([a-f0-9]{32})$/i;

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Validates and normalizes a phone number into E.164 digits WITHOUT leading '+'.
 * Uses libphonenumber-js for strict validation; never guesses country codes.
 */
export function normalizePhoneDigits(raw: string, countryIso?: string): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // If explicit international format with '+', parse directly
  if (trimmed.startsWith("+")) {
    const parsed = parsePhoneNumberFromString(trimmed);
    if (!parsed || !parsed.isValid()) return null;
    const digits = parsed.number.slice(1);
    return DIGITS_ONLY.test(digits) ? digits : null;
  }

  // If country ISO provided from picker, parse using explicit country
  if (countryIso) {
    const parsed = parsePhoneNumberFromString(trimmed, countryIso.toUpperCase() as Parameters<typeof parsePhoneNumberFromString>[1]);
    if (!parsed || !parsed.isValid()) return null;
    const digits = parsed.number.slice(1);
    return DIGITS_ONLY.test(digits) ? digits : null;
  }

  // Fallback for already-normalized webhook sender digits (from Meta)
  const stripped = trimmed.replace(/\D/g, "");
  return DIGITS_ONLY.test(stripped) ? stripped : null;
}

/** Strict parser ONLY for trusted Meta webhook sender `from` digits. Never accepts BSUID. */
export function strictMetaSenderDigits(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const cleaned = value.startsWith("+") ? value.slice(1) : value;
  return DIGITS_ONLY.test(cleaned) ? cleaned : null;
}

export function getTrustedClientIpHash(req: Request): string {
  const trustProxy = process.env.TRUST_PROXY === "true";
  const rawIp = trustProxy
    ? (req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip")?.trim() || "unknown")
    : "local";
  return sha256Hex(`${process.env.SESSION_SECRET || "eazi"}:${rawIp}`);
}

export function shouldUseSecureCookie(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto === "https";
  return req.url.startsWith("https://") && !req.url.includes("localhost") && !req.url.includes("127.0.0.1");
}

export function capitalizeFirst(input: string): string {
  const t = input.trim();
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export async function getAuthenticatedSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const tokenHash = sha256Hex(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          assignments: {
            include: { business: true },
            orderBy: { createdAt: "desc" },
          },
          ownedBusinesses: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });
  if (!session || session.expiresAt.getTime() < Date.now()) {
    return null;
  }
  return session;
}

export function getWhatsAppConfig() {
  return {
    businessNumber: (process.env.WA_BUSINESS_NUMBER || "").replace(/^\+/, "").trim(),
    phoneNumberId: (process.env.WA_PHONE_NUMBER_ID || "").trim(),
    wabaId: (process.env.WA_WABA_ID || "").trim(),
    appSecret: (process.env.META_APP_SECRET || "").trim(),
    verifyToken: (process.env.WA_VERIFY_TOKEN || "").trim(),
  };
}
