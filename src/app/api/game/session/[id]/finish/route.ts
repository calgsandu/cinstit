import { NextResponse } from "next/server";
import { z } from "zod";
import { finishGameSession } from "@/features/game/server/sessions";
import { findMatchingRule } from "@/features/game/server/rewards";
import { db } from "@/lib/db";

const bodySchema = z.object({ flapTicks: z.array(z.number()).max(10_000) });

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return NextResponse.json({ error: "Sesiune invalidă." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Body invalid." }, { status: 400 });
  }
  const result = await finishGameSession(sessionId, parsed.data.flapTicks);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: result.status });
  }
  const rule = await findMatchingRule(db, result.score);
  return NextResponse.json({
    score: result.score,
    reward: rule
      ? {
          tipPremiu: rule.tipPremiu,
          valoare: rule.valoare,
          scorMinim: rule.scorMinim,
        }
      : null,
  });
}
