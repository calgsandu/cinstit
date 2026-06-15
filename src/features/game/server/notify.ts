import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  jocPremii,
  jocReguliPremii,
  jocReguliProduse,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import { getNeonUserById } from "@/lib/server/neon-auth-users";
import { sendGameRewardEmail } from "@/lib/notifications/game-reward";
import { describeReward } from "@/features/game/lib/reward-label";

// Trimite emailul cu codul castigat. Niciodata nu arunca — claim-ul nu trebuie
// sa esueze din cauza emailului.
export async function sendRewardClaimedEmail(input: {
  userId: string;
  cod: string;
  expiraLa: string;
}) {
  try {
    const user = await getNeonUserById(input.userId);
    const email = user?.email?.trim();
    if (!email) return;

    const [reward] = await db
      .select({
        regulaId: jocPremii.regulaId,
        tipPremiu: jocReguliPremii.tipPremiu,
        aplicaPe: jocReguliPremii.aplicaPe,
        valoare: jocReguliPremii.valoare,
      })
      .from(jocPremii)
      .innerJoin(jocReguliPremii, eq(jocReguliPremii.id, jocPremii.regulaId))
      .where(eq(jocPremii.cod, input.cod))
      .limit(1);
    if (!reward) return;

    const prodRows = await db
      .select({ name: produse.nume })
      .from(jocReguliProduse)
      .innerJoin(
        varianteProduse,
        eq(varianteProduse.id, jocReguliProduse.variantaProdusId),
      )
      .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
      .where(eq(jocReguliProduse.regulaId, reward.regulaId));

    await sendGameRewardEmail({
      to: email,
      name: user?.name ?? null,
      cod: input.cod,
      expiraLa: input.expiraLa,
      rewardLabel: describeReward({
        tipPremiu: reward.tipPremiu,
        aplicaPe: reward.aplicaPe,
        valoare: reward.valoare,
        produse: prodRows,
      }),
    });
  } catch (error) {
    console.error("Failed to send game reward email", error);
  }
}
