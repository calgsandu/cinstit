import { and, desc, eq, ilike, isNull, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  jocPremii,
  jocReguliPremii,
  jocReguliProduse,
  jocSesiuni,
  preturi,
  produse,
  setariStorefront,
  varianteProduse,
} from "@/lib/db/schema";
import type {
  AplicarePremiuJoc,
  GameAdminSnapshot,
  GameProductOption,
  GameRule,
  GameRuleProduct,
  GameRewardRow,
  GameSettings,
  TipPremiuJoc,
} from "@/features/admin-game/types";

export type GameRulePayload = {
  scorMinim: number;
  tipPremiu: TipPremiuJoc;
  aplicaPe: AplicarePremiuJoc;
  valoare: number | null;
  variantIds: number[];
  valabilitateZile: number;
  esteActiva: boolean;
};

export async function listGameRules(): Promise<GameRule[]> {
  const rows = await db
    .select({
      id: jocReguliPremii.id,
      scorMinim: jocReguliPremii.scorMinim,
      tipPremiu: jocReguliPremii.tipPremiu,
      aplicaPe: jocReguliPremii.aplicaPe,
      valoare: jocReguliPremii.valoare,
      valabilitateZile: jocReguliPremii.valabilitateZile,
      esteActiva: jocReguliPremii.esteActiva,
    })
    .from(jocReguliPremii)
    .where(isNull(jocReguliPremii.deletedAt))
    .orderBy(desc(jocReguliPremii.scorMinim));

  if (rows.length === 0) return [];

  // Produsele tinta per regula (din tabela de legatura).
  const productRows = await db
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
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId));

  const byRule = new Map<number, GameRuleProduct[]>();
  for (const p of productRows) {
    const bucket = byRule.get(p.regulaId) ?? [];
    bucket.push({ variantId: p.variantId, name: p.name });
    byRule.set(p.regulaId, bucket);
  }

  return rows.map((r) => ({ ...r, produse: byRule.get(r.id) ?? [] }));
}

// Cauta variante de produs dupa nume sau SKU pentru selectorul de premiu-produs
// din admin. Pretul standard curent e doar informativ.
export async function searchGameRewardProducts(
  query: string,
  limit = 10,
): Promise<GameProductOption[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const like = `%${q}%`;

  const rows = await db
    .select({
      variantId: varianteProduse.id,
      name: produse.nume,
      sku: varianteProduse.sku,
      price: sql<string | null>`(
        select ${preturi.valoare} from ${preturi}
        where ${preturi.variantaProdusId} = ${varianteProduse.id}
          and ${preturi.tip} = 'standard'
          and ${preturi.validPana} is null
        order by ${preturi.validDin} desc
        limit 1
      )`,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        or(ilike(produse.nume, like), ilike(varianteProduse.sku, like)),
      ),
    )
    .orderBy(produse.nume)
    .limit(limit);
  return rows;
}

async function assertUniqueThreshold(scorMinim: number, excludeId?: number) {
  const conditions = [
    isNull(jocReguliPremii.deletedAt),
    eq(jocReguliPremii.scorMinim, scorMinim),
  ];
  if (excludeId !== undefined) {
    conditions.push(ne(jocReguliPremii.id, excludeId));
  }
  const [duplicate] = await db
    .select({ id: jocReguliPremii.id })
    .from(jocReguliPremii)
    .where(and(...conditions))
    .limit(1);
  if (duplicate) {
    throw new Error(`Există deja o regulă pentru pragul de ${scorMinim} puncte.`);
  }
}

const toValoare = (value: number | null) =>
  value === null ? null : value.toFixed(2);

async function replaceRuleProducts(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  ruleId: number,
  aplicaPe: AplicarePremiuJoc,
  variantIds: number[],
) {
  await tx.delete(jocReguliProduse).where(eq(jocReguliProduse.regulaId, ruleId));
  if (aplicaPe === "produse" && variantIds.length > 0) {
    const unique = Array.from(new Set(variantIds));
    await tx.insert(jocReguliProduse).values(
      unique.map((variantId) => ({ regulaId: ruleId, variantaProdusId: variantId })),
    );
  }
}

export async function createGameRule(payload: GameRulePayload) {
  await assertUniqueThreshold(payload.scorMinim);
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(jocReguliPremii)
      .values({
        scorMinim: payload.scorMinim,
        tipPremiu: payload.tipPremiu,
        aplicaPe: payload.aplicaPe,
        valoare: toValoare(payload.valoare),
        variantaProdusId: payload.variantIds[0] ?? null,
        valabilitateZile: payload.valabilitateZile,
        esteActiva: payload.esteActiva,
      })
      .returning({ id: jocReguliPremii.id });
    if (!created) throw new Error("Nu s-a putut crea regula.");
    await replaceRuleProducts(tx, created.id, payload.aplicaPe, payload.variantIds);
  });
}

export async function updateGameRule(id: number, payload: GameRulePayload) {
  await assertUniqueThreshold(payload.scorMinim, id);
  await db.transaction(async (tx) => {
    await tx
      .update(jocReguliPremii)
      .set({
        scorMinim: payload.scorMinim,
        tipPremiu: payload.tipPremiu,
        aplicaPe: payload.aplicaPe,
        valoare: toValoare(payload.valoare),
        variantaProdusId: payload.variantIds[0] ?? null,
        valabilitateZile: payload.valabilitateZile,
        esteActiva: payload.esteActiva,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(jocReguliPremii.id, id), isNull(jocReguliPremii.deletedAt)));
    await replaceRuleProducts(tx, id, payload.aplicaPe, payload.variantIds);
  });
}

export async function softDeleteGameRule(id: number) {
  await db
    .update(jocReguliPremii)
    .set({ deletedAt: new Date().toISOString(), esteActiva: false })
    .where(and(eq(jocReguliPremii.id, id), isNull(jocReguliPremii.deletedAt)));
}

export async function listGameRewards(limit = 100): Promise<GameRewardRow[]> {
  const rows = await db
    .select({
      id: jocPremii.id,
      cod: jocPremii.cod,
      status: jocPremii.status,
      userId: jocPremii.userId,
      scor: jocSesiuni.scor,
      tipPremiu: jocReguliPremii.tipPremiu,
      valoare: jocReguliPremii.valoare,
      expiraLa: jocPremii.expiraLa,
      comandaId: jocPremii.comandaId,
      createdAt: jocPremii.createdAt,
    })
    .from(jocPremii)
    .innerJoin(jocReguliPremii, eq(jocReguliPremii.id, jocPremii.regulaId))
    .innerJoin(jocSesiuni, eq(jocSesiuni.id, jocPremii.sesiuneId))
    .orderBy(desc(jocPremii.createdAt))
    .limit(limit);
  return rows;
}

export async function expireGameReward(id: number) {
  await db
    .update(jocPremii)
    .set({ status: "expirat" })
    .where(and(eq(jocPremii.id, id), eq(jocPremii.status, "activ")));
}

export async function getGameSettings(): Promise<GameSettings> {
  const [row] = await db
    .select({
      jocActiv: setariStorefront.jocActiv,
      jocPremiiPeZi: setariStorefront.jocPremiiPeZi,
    })
    .from(setariStorefront)
    .limit(1);
  return row ?? { jocActiv: true, jocPremiiPeZi: 1 };
}

export async function updateGameSettings(settings: GameSettings) {
  await db
    .update(setariStorefront)
    .set({
      jocActiv: settings.jocActiv,
      jocPremiiPeZi: settings.jocPremiiPeZi,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(setariStorefront.id, 1));
}

export async function getGameAdminSnapshot(): Promise<GameAdminSnapshot> {
  const [rules, rewards, settings] = await Promise.all([
    listGameRules(),
    listGameRewards(),
    getGameSettings(),
  ]);
  return { rules, rewards, settings };
}
