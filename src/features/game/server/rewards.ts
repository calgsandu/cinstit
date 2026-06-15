import { randomBytes } from "node:crypto";
import { and, desc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  jocPremii,
  jocReguliPremii,
  jocReguliProduse,
  jocSesiuni,
  produse,
  setariStorefront,
  varianteProduse,
} from "@/lib/db/schema";
import type { GameRewardType } from "@/features/game/lib/reward-label";

// Fara caractere ambigue (0/O, 1/I/L).
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateRewardCode(): string {
  const bytes = randomBytes(8);
  let out = "";
  for (let i = 0; i < 8; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `JOC-${out.slice(0, 4)}-${out.slice(4)}`;
}

type DbOrTx = Pick<typeof db, "select">;

// Regula activa cu cel mai mare prag atins de scor.
export async function findMatchingRule(executor: DbOrTx, score: number) {
  const [rule] = await executor
    .select()
    .from(jocReguliPremii)
    .where(
      and(
        eq(jocReguliPremii.esteActiva, true),
        isNull(jocReguliPremii.deletedAt),
        lte(jocReguliPremii.scorMinim, score),
      ),
    )
    .orderBy(desc(jocReguliPremii.scorMinim))
    .limit(1);
  return rule ?? null;
}

export type UserRewardProduct = { variantId: number; name: string };

export type UserGameReward = {
  id: number;
  cod: string;
  status: "activ" | "folosit" | "expirat";
  tipPremiu: GameRewardType;
  aplicaPe: "toate" | "produse";
  valoare: string | null;
  produse: UserRewardProduct[];
  expiraLa: string;
  comandaId: number | null;
  createdAt: string;
};

// Toate premiile castigate de un user (pentru pagina "Premiile mele" + checkout).
export async function getUserGameRewards(
  userId: string,
): Promise<UserGameReward[]> {
  const rows = await db
    .select({
      id: jocPremii.id,
      regulaId: jocPremii.regulaId,
      cod: jocPremii.cod,
      status: jocPremii.status,
      tipPremiu: jocReguliPremii.tipPremiu,
      aplicaPe: jocReguliPremii.aplicaPe,
      valoare: jocReguliPremii.valoare,
      expiraLa: jocPremii.expiraLa,
      comandaId: jocPremii.comandaId,
      createdAt: jocPremii.createdAt,
    })
    .from(jocPremii)
    .innerJoin(jocReguliPremii, eq(jocReguliPremii.id, jocPremii.regulaId))
    .where(eq(jocPremii.userId, userId))
    .orderBy(desc(jocPremii.createdAt));

  if (rows.length === 0) return [];

  const ruleIds = Array.from(new Set(rows.map((r) => r.regulaId)));
  const prodRows = await db
    .select({
      regulaId: jocReguliProduse.regulaId,
      variantId: jocReguliProduse.variantaProdusId,
      name: produse.nume,
    })
    .from(jocReguliProduse)
    .innerJoin(
      varianteProduse,
      eq(varianteProduse.id, jocReguliProduse.variantaProdusId),
    )
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(inArray(jocReguliProduse.regulaId, ruleIds));

  const byRule = new Map<number, UserRewardProduct[]>();
  for (const p of prodRows) {
    const bucket = byRule.get(p.regulaId) ?? [];
    bucket.push({ variantId: p.variantId, name: p.name });
    byRule.set(p.regulaId, bucket);
  }

  return rows.map(({ regulaId, ...r }) => ({
    ...r,
    produse: byRule.get(regulaId) ?? [],
  }));
}

// Doar premiile inca valabile (active si neexpirate) — pentru selectorul de
// la checkout.
export async function getActiveUserGameRewards(
  userId: string,
): Promise<UserGameReward[]> {
  const all = await getUserGameRewards(userId);
  const now = Date.now();
  return all.filter(
    (r) => r.status === "activ" && new Date(r.expiraLa).getTime() >= now,
  );
}

export type ClaimResult =
  | {
      ok: true;
      cod: string;
      expiraLa: string;
      tipPremiu: "discount_procent" | "discount_fix" | "produs";
      valoare: string | null;
      variantaProdusId: number | null;
    }
  | { ok: false; status: number; message: string };

export async function claimReward(args: {
  sessionId: number;
  userId: string;
}): Promise<ClaimResult> {
  return db.transaction(async (tx) => {
    // Serializeaza claim-urile aceluiasi user: limita pe zi nu poate fi
    // depasita prin claim-uri paralele (acelasi pattern ca la checkout).
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${args.userId}))`,
    );

    const [session] = await tx
      .select()
      .from(jocSesiuni)
      .where(eq(jocSesiuni.id, args.sessionId))
      .limit(1);
    if (!session || session.status !== "validata" || session.scor === null) {
      return { ok: false as const, status: 409, message: "Sesiune nevalidată." };
    }
    if (session.userId !== args.userId) {
      return {
        ok: false as const,
        status: 403,
        message: "Sesiunea nu îți aparține.",
      };
    }

    const [existingClaim] = await tx
      .select({ id: jocPremii.id })
      .from(jocPremii)
      .where(eq(jocPremii.sesiuneId, session.id))
      .limit(1);
    if (existingClaim) {
      return {
        ok: false as const,
        status: 409,
        message: "Premiul pentru această sesiune a fost deja revendicat.",
      };
    }

    const [settings] = await tx
      .select({ dailyLimit: setariStorefront.jocPremiiPeZi })
      .from(setariStorefront)
      .limit(1);
    const dailyLimit = settings?.dailyLimit ?? 1;
    const [counted] = await tx
      .select({ count: sql<number>`count(*)::int` })
      .from(jocPremii)
      .where(
        and(
          eq(jocPremii.userId, args.userId),
          gte(jocPremii.createdAt, sql`now() - interval '24 hours'`),
        ),
      );
    if ((counted?.count ?? 0) >= dailyLimit) {
      return {
        ok: false as const,
        status: 429,
        message: `Ai atins limita de ${dailyLimit} premiu/zi. Revino mâine.`,
      };
    }

    const rule = await findMatchingRule(tx, session.scor);
    if (!rule) {
      return {
        ok: false as const,
        status: 404,
        message: "Scorul nu atinge niciun prag de premiu.",
      };
    }

    const cod = generateRewardCode();
    const expiraLa = new Date(
      Date.now() + rule.valabilitateZile * 24 * 3600 * 1000,
    ).toISOString();
    // joc_premii.sesiune_id UNIQUE => un singur claim per sesiune, garantat de DB.
    const [reward] = await tx
      .insert(jocPremii)
      .values({
        userId: args.userId,
        regulaId: rule.id,
        sesiuneId: session.id,
        cod,
        expiraLa,
      })
      .returning({ cod: jocPremii.cod, expiraLa: jocPremii.expiraLa });
    if (!reward) {
      return { ok: false as const, status: 500, message: "Claim eșuat." };
    }
    return {
      ok: true as const,
      cod: reward.cod,
      expiraLa: reward.expiraLa,
      tipPremiu: rule.tipPremiu,
      valoare: rule.valoare,
      variantaProdusId: rule.variantaProdusId,
    };
  });
}
