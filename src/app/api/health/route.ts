import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();

  try {
    await db.execute(sql`select 1`);
  } catch {
    return NextResponse.json(
      {
        status: "error",
        db: "unreachable",
        checkedAt: new Date().toISOString(),
      },
      { status: 503 },
    );
  }

  return NextResponse.json({
    status: "ok",
    db: "reachable",
    latencyMs: Date.now() - startedAt,
    checkedAt: new Date().toISOString(),
  });
}
