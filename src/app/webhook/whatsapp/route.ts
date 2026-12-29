import crypto from "crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  VERIFY_COMMAND_RE,
  getWhatsAppConfig,
  safeEqual,
  sha256Hex,
  strictMetaSenderDigits,
} from "@/lib/security";

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB limit

/** Meta webhook verification handshake */
export async function GET(req: Request) {
  const cfg = getWhatsAppConfig();
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token") || "";
  const challenge = url.searchParams.get("hub.challenge");

  if (
    mode === "subscribe" &&
    cfg.verifyToken &&
    safeEqual(token, cfg.verifyToken) &&
    challenge !== null
  ) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return new NextResponse("Forbidden", { status: 403 });
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: {
        metadata?: { phone_number_id?: string };
        messages?: Array<{
          id?: string;
          from?: unknown;
          user_id?: unknown; // BSUID — NEVER treat as phone number!
          type?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
}

/**
 * Inbound-only Meta WhatsApp Cloud API webhook.
 * - Verifies X-Hub-Signature-256 over raw bytes BEFORE JSON parsing.
 * - Enforces 1 MB body limit, recipient phone_number_id check, and WABA check (when configured).
 * - Deduplicates by Meta message ID atomically.
 * - Never infers sender phone from BSUID (user_id) or user-typed text/contact cards.
 * - Sends NO outbound OTP or automatic reply.
 */
export async function POST(req: Request) {
  const cfg = getWhatsAppConfig();
  if (!cfg.appSecret || !cfg.phoneNumberId) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  }

  const rawBuf = Buffer.from(await req.arrayBuffer());
  if (rawBuf.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  const signature = req.headers.get("x-hub-signature-256") || "";
  const expected = "sha256=" + crypto.createHmac("sha256", cfg.appSecret).update(rawBuf).digest("hex");
  if (!safeEqual(expected, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 403 });
  }

  let payload: MetaWebhookPayload;
  try {
    payload = JSON.parse(rawBuf.toString("utf8"));
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (payload?.object !== "whatsapp_business_account") {
    return NextResponse.json({ ok: true });
  }

  const now = Math.floor(Date.now() / 1000);

  await prisma.$transaction(async (tx) => {
    for (const entry of payload.entry || []) {
      if (cfg.wabaId && entry.id && entry.id !== cfg.wabaId) continue;

      for (const change of entry.changes || []) {
        const value = change.value;
        if (change.field !== "messages") continue;
        if (value?.metadata?.phone_number_id !== cfg.phoneNumberId) continue;

        for (const msg of value.messages || []) {
          if (msg.type !== "text" || typeof msg.id !== "string" || !msg.id) continue;

          // Atomic deduplication by Meta message ID
          const existing = await tx.webhookEvent.findUnique({ where: { id: msg.id } });
          if (existing) continue;
          await tx.webhookEvent.create({ data: { id: msg.id, receivedAt: now } });

          // STRICT: Only trust Meta's actual sender phone field (`from`).
          // Never infer phone from BSUID (`user_id`), message text, or contact card!
          const sender = strictMetaSenderDigits(msg.from);
          const bodyText = typeof msg.text?.body === "string" ? msg.text.body.trim() : "";
          const match = VERIFY_COMMAND_RE.exec(bodyText);
          if (!sender || !match) continue;

          const codeHash = sha256Hex(match[1].toLowerCase());
          await tx.verificationChallenge.updateMany({
            where: {
              codeHash,
              phone: sender,
              expiresAt: { gt: now },
              verifiedAt: null,
            },
            data: { verifiedAt: now },
          });
        }
      }
    }
  });

  // Acknowledge ONLY after DB transaction commits. Zero outbound reply!
  return NextResponse.json({ ok: true });
}
