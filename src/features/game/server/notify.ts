import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { produse, varianteProduse } from "@/lib/db/schema";
import { getNeonUserById } from "@/lib/server/neon-auth-users";
import { sendGameRewardEmail } from "@/lib/notifications/game-reward";
import { describeReward, type GameRewardType } from "@/features/game/lib/reward-label";

type RewardEmailInput = {
  userId: string;
  cod: string;
  expiraLa: string;
  tipPremiu: GameRewardType;
  valoare: string | null;
  variantaProdusId: number | null;
};

// Trimite emailul cu codul castigat. Niciodata nu arunca — claim-ul nu trebuie
// sa esueze din cauza emailului.
export async function sendRewardClaimedEmail(input: RewardEmailInput) {
  try {
    const user = await getNeonUserById(input.userId);
    const email = user?.email?.trim();
    if (!email) return;

    let productName: string | null = null;
    if (input.tipPremiu === "produs" && input.variantaProdusId) {
      const [row] = await db
        .select({ nume: produse.nume })
        .from(varianteProduse)
        .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
        .where(eq(varianteProduse.id, input.variantaProdusId))
        .limit(1);
      productName = row?.nume ?? null;
    }

    await sendGameRewardEmail({
      to: email,
      name: user?.name ?? null,
      cod: input.cod,
      expiraLa: input.expiraLa,
      rewardLabel: describeReward({
        tipPremiu: input.tipPremiu,
        valoare: input.valoare,
        productName,
      }),
    });
  } catch (error) {
    console.error("Failed to send game reward email", error);
  }
}
