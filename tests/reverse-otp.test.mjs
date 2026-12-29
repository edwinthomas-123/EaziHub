import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3014";
const APP_SECRET = process.env.META_APP_SECRET || "eazibusiness-local-test-app-secret";
const VERIFY_TOKEN = process.env.WA_VERIFY_TOKEN || "eazibusiness-local-verify-token";
const PHONE_ID = process.env.WA_PHONE_NUMBER_ID || "eazibusiness-test-phone-id";

const prisma = new PrismaClient();

function sign(raw, secret = APP_SECRET) {
  return "sha256=" + crypto.createHmac("sha256", secret).update(raw).digest("hex");
}

async function startChallenge(phone, countryIso = "IN") {
  const res = await fetch(`${BASE}/api/auth/reverse-otp/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ phone, countryIso }),
  });
  const cookie = res.headers.get("set-cookie")?.split(";")[0] || "";
  const data = await res.json();
  const parsedUrl = data.url ? new URL(data.url) : null;
  const text = parsedUrl ? parsedUrl.searchParams.get("text") : null;
  return { status: res.status, data, cookie, text };
}

async function pollStatus(id, pollToken) {
  const headers = pollToken ? { Authorization: `Bearer ${pollToken}` } : {};
  const res = await fetch(`${BASE}/api/auth/reverse-otp/status/${id}`, { headers });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

async function sendWebhook({ sender = "919847011223", mid, text, secret = APP_SECRET, pid = PHONE_ID, bsuidOnly = false }) {
  const msg = { id: mid || `wamid.${crypto.randomBytes(6).toString("hex")}`, type: "text", text: { body: text } };
  if (bsuidOnly) msg.user_id = "IN.hidden_bsuid_example";
  else if (sender !== null) msg.from = sender;

  const payload = {
    object: "whatsapp_business_account",
    entry: [{ changes: [{ field: "messages", value: { metadata: { phone_number_id: pid }, messages: [msg] } }] }],
  };
  const raw = Buffer.from(JSON.stringify(payload));
  const res = await fetch(`${BASE}/webhook/whatsapp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Hub-Signature-256": sign(raw, secret) },
    body: raw,
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

// Helper: clean challenges & events before each run
test.before(async () => {
  await prisma.verificationChallenge.deleteMany();
  await prisma.webhookEvent.deleteMany();
});

test.after(async () => {
  await prisma.$disconnect();
});

test("1. Webhook GET handshake succeeds with valid token and rejects wrong token", async () => {
  const ok = await fetch(`${BASE}/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=${VERIFY_TOKEN}&hub.challenge=987654`);
  assert.equal(ok.status, 200);
  assert.equal(await ok.text(), "987654");

  const bad = await fetch(`${BASE}/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=987654`);
  assert.equal(bad.status, 403);
});

test("2. Valid sender + exact VERIFY command verifies challenge & deduplicates replay", async () => {
  const ch = await startChallenge("9847011223", "IN");
  assert.equal(ch.status, 200);
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "pending");

  const mid = `wamid.replay_${Date.now()}`;
  const wh1 = await sendWebhook({ sender: "919847011223", mid, text: ch.text });
  assert.equal(wh1.status, 200);
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "verified");

  // Replayed message ID must be ignored
  const beforeCount = await prisma.webhookEvent.count({ where: { id: mid } });
  const wh2 = await sendWebhook({ sender: "919847011223", mid, text: ch.text });
  assert.equal(wh2.status, 200);
  const afterCount = await prisma.webhookEvent.count({ where: { id: mid } });
  assert.equal(beforeCount, 1);
  assert.equal(afterCount, 1);
});

test("3. Wrong sender phone does NOT verify", async () => {
  const ch = await startChallenge("9847011224", "IN");
  assert.equal(ch.status, 200);
  await sendWebhook({ sender: "919847099999", text: ch.text });
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "pending");
});

test("4. Hidden sender (BSUID user_id only, no from phone) does NOT verify", async () => {
  const ch = await startChallenge("9847011225", "IN");
  assert.equal(ch.status, 200);
  await sendWebhook({ bsuidOnly: true, text: ch.text });
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "pending");
});

test("5. Forged X-Hub-Signature-256 returns 403 and does NOT verify", async () => {
  const ch = await startChallenge("9847011226", "IN");
  assert.equal(ch.status, 200);
  const wh = await sendWebhook({ sender: "919847011226", text: ch.text, secret: "forged-secret" });
  assert.equal(wh.status, 403);
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "pending");
});

test("6. Wrong recipient phone_number_id is ignored", async () => {
  const ch = await startChallenge("9847011227", "IN");
  assert.equal(ch.status, 200);
  await sendWebhook({ sender: "919847011227", text: ch.text, pid: "wrong-recipient-id" });
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "pending");
});

test("7. Wrong VERIFY challenge code does NOT verify", async () => {
  const ch = await startChallenge("9847011228", "IN");
  assert.equal(ch.status, 200);
  await sendWebhook({ sender: "919847011228", text: "VERIFY " + "0".repeat(32) });
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "pending");
});

test("8. Expired challenge returns expired and cannot be verified", async () => {
  const ch = await startChallenge("9847011229", "IN");
  assert.equal(ch.status, 200);
  await prisma.verificationChallenge.update({ where: { id: ch.data.id }, data: { expiresAt: 0 } });
  await sendWebhook({ sender: "919847011229", text: ch.text });
  assert.equal((await pollStatus(ch.data.id, ch.data.poll_token)).body.status, "expired");
});

test("9. Unauthorized status polling returns 404", async () => {
  const ch = await startChallenge("9847011230", "IN");
  assert.equal((await pollStatus(ch.data.id, null)).status, 404);
  assert.equal((await pollStatus(ch.data.id, "wrong-bearer-token")).status, 404);
});

test("10. Rate limit enforces max 5 challenges per phone per hour (HTTP 429)", async () => {
  const testPhone = "9847011999";
  for (let i = 0; i < 5; i++) {
    const r = await startChallenge(testPhone, "IN");
    assert.equal(r.status, 200, `Attempt ${i + 1} should succeed`);
  }
  const blocked = await startChallenge(testPhone, "IN");
  assert.equal(blocked.status, 429);
});
