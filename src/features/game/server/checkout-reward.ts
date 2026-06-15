import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jocPremii, jocReguliPremii } from "@/lib/db/schema";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export class GameRewardError extends Error {}

type CheckoutItem = { variantId: number; unitPrice: number; lineTotal: number };

// Ruleaza DOAR in interiorul tranzactiei de checkout. Blocheaza randul
// codului (FOR UPDATE) ca sa nu poata fi folosit de doua comenzi in paralel.
export async function resolveGameRewardForCheckoutTx(
  tx: DbTransaction,
  args: {
    code: string;
    authUserId: string | null;
    items: CheckoutItem[];
    subtotal: number;
  },
): Promise<{ rewardId: number; discountValue: number }> {
  if (!args.authUserId) {
    throw new GameRewardError(
      "Codurile de joc se folosesc doar cu cont autentificat.",
    );
  }
  const normalized = args.code.trim().toUpperCase();
  const [reward] = await tx
    .select({
      id: jocPremii.id,
      userId: jocPremii.userId,
      status: jocPremii.status,
      expiraLa: jocPremii.expiraLa,
      tipPremiu: jocReguliPremii.tipPremiu,
      valoare: jocReguliPremii.valoare,
      variantaProdusId: jocReguliPremii.variantaProdusId,
    })
    .from(jocPremii)
    .innerJoin(jocReguliPremii, eq(jocReguliPremii.id, jocPremii.regulaId))
    .where(eq(jocPremii.cod, normalized))
    .for("update", { of: jocPremii })
    .limit(1);

  if (!reward) throw new GameRewardError("Cod promoțional invalid.");
  if (reward.userId !== args.authUserId) {
    throw new GameRewardError("Codul aparține altui cont.");
  }
  if (reward.status === "folosit") {
    throw new GameRewardError("Codul a fost deja folosit.");
  }
  if (
    reward.status === "expirat" ||
    new Date(reward.expiraLa).getTime() < Date.now()
  ) {
    throw new GameRewardError("Codul a expirat.");
  }

  let discountValue = 0;
  if (reward.tipPremiu === "produs") {
    const item = args.items.find(
      (i) => i.variantId === reward.variantaProdusId,
    );
    if (!item) {
      throw new GameRewardError(
        "Adaugă produsul-premiu în coș pentru a folosi acest cod.",
      );
    }
    discountValue = item.unitPrice;
  } else if (reward.tipPremiu === "discount_procent") {
    discountValue = (args.subtotal * Number(reward.valoare)) / 100;
  } else {
    discountValue = Math.min(Number(reward.valoare), args.subtotal);
  }
  discountValue = Math.min(Number(discountValue.toFixed(2)), args.subtotal);

  return { rewardId: reward.id, discountValue };
}

export async function markGameRewardUsedTx(
  tx: DbTransaction,
  rewardId: number,
  orderId: number,
) {
  await tx
    .update(jocPremii)
    .set({ status: "folosit" as const, comandaId: orderId })
    .where(and(eq(jocPremii.id, rewardId), sql`${jocPremii.status} = 'activ'`));
}
