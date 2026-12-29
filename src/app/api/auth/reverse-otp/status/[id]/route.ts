import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { safeEqual, sha256Hex } from "@/lib/security";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const token = auth.slice(7);
  if (!token) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const { id } = await context.params;
  if (!/^[a-f0-9]{32}$/.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const row = await prisma.verificationChallenge.findUnique({
    where: { id },
    select: { pollHash: true, expiresAt: true, verifiedAt: true, consumedAt: true },
  });

  if (!row || !safeEqual(row.pollHash, sha256Hex(token))) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }

  const now = Math.floor(Date.now() / 1000);
  const status =
    row.consumedAt !== null
      ? "consumed"
      : row.verifiedAt !== null
      ? "verified"
      : row.expiresAt <= now
      ? "expired"
      : "pending";

  return NextResponse.json({ status }, { headers: { "Cache-Control": "no-store" } });
}
