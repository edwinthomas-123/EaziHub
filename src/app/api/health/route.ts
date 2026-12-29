import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const t = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      status: "healthy",
      app: "eazihub",
      dbLatencyMs: Date.now() - t,
      uptimeSec: Math.round(process.uptime()),
    });
  } catch {
    return NextResponse.json({ status: "degraded" }, { status: 503 });
  }
}
