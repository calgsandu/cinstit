import { NextResponse } from "next/server";
import { claimReward, sendRewardClaimedEmail } from "@/features/game/server";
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
  // Trimite codul si pe email (nu blocheaza raspunsul daca esueaza).
  await sendRewardClaimedEmail({
    userId,
    cod: result.cod,
    expiraLa: result.expiraLa,
    tipPremiu: result.tipPremiu,
    valoare: result.valoare,
    variantaProdusId: result.variantaProdusId,
  });
  return NextResponse.json(result);
}
