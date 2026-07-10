import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { finishGameSession, findMatchingRule } from "@/features/game/server";
import { db } from "@/lib/db";
import { STOREFRONT_LEADERBOARD_CACHE_TAG } from "@/features/storefront/cache";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";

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
  revalidateTag(STOREFRONT_LEADERBOARD_CACHE_TAG, "max");
  void purgeCloudflareStorefrontCache();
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
