import { NextResponse } from "next/server";
import { claimReward } from "@/features/game/server/rewards";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const sessionId = Number(id);
  if (!Number.isInteger(sessionId) || sessionId <= 0) {
    return NextResponse.json({ error: "Sesiune invalidă." }, { status: 400 });
  }
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    return NextResponse.json(
      { error: "Autentifică-te pentru a revendica premiul." },
      { status: 401 },
    );
  }
  const result = await claimReward({ sessionId, userId });
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: result.status });
  }
  return NextResponse.json(result);
}
