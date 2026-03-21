import { and, eq, gt, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jurnalMutatiiPublice } from "@/lib/db/schema";
import { getClientKeyHash, hashValue } from "@/lib/security/client-request";

type ReadRateLimitInput = {
  scope: string;
  action: string;
  requestHeaders: Headers;
  rateLimitKey?: string;
  perClientWindowMs?: number;
  perClientMax?: number;
  globalWindowMs?: number;
  globalMax?: number;
};

export class ReadRateLimitError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 429) {
    super(message);
    this.name = "ReadRateLimitError";
    this.statusCode = statusCode;
  }
}

export const enforceReadRateLimit = async (input: ReadRateLimitInput) => {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const perClientWindowMs = input.perClientWindowMs ?? 60_000;
  const perClientMax = input.perClientMax ?? 30;
  const globalWindowMs = input.globalWindowMs ?? 60_000;
  const globalMax = input.globalMax ?? 240;
  const clientKeyHash = getClientKeyHash(input.requestHeaders);
  const storedClientKeyHash = clientKeyHash ?? hashValue("missing-trusted-client-ip");
  const rateLimitKey = input.rateLimitKey ?? "global";

  await db.transaction(async (tx) => {
    await tx
      .delete(jurnalMutatiiPublice)
      .where(lte(jurnalMutatiiPublice.expiresAt, nowIso));

    const perClientWindowStart = new Date(now - perClientWindowMs).toISOString();
    const globalWindowStart = new Date(now - globalWindowMs).toISOString();

    const [perClientRows, globalRows] = await Promise.all([
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(jurnalMutatiiPublice)
        .where(
          and(
            eq(jurnalMutatiiPublice.entryType, "rate_limit"),
            eq(jurnalMutatiiPublice.scope, input.scope),
            eq(jurnalMutatiiPublice.action, input.action),
            eq(jurnalMutatiiPublice.clientKeyHash, storedClientKeyHash),
            eq(jurnalMutatiiPublice.rateLimitKey, rateLimitKey),
            gt(jurnalMutatiiPublice.createdAt, perClientWindowStart),
          ),
        ),
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(jurnalMutatiiPublice)
        .where(
          and(
            eq(jurnalMutatiiPublice.entryType, "rate_limit"),
            eq(jurnalMutatiiPublice.scope, input.scope),
            eq(jurnalMutatiiPublice.action, input.action),
            eq(jurnalMutatiiPublice.rateLimitKey, rateLimitKey),
            gt(jurnalMutatiiPublice.createdAt, globalWindowStart),
          ),
        ),
    ]);

    if (clientKeyHash && Number(perClientRows[0]?.count ?? 0) >= perClientMax) {
      throw new ReadRateLimitError(
        "Prea multe cautari intr-un interval scurt. Incearca din nou.",
      );
    }

    if (Number(globalRows[0]?.count ?? 0) >= globalMax) {
      throw new ReadRateLimitError(
        "Serviciul de cautare este limitat temporar. Incearca din nou in cateva momente.",
      );
    }

    await tx.insert(jurnalMutatiiPublice).values({
      scope: input.scope,
      action: input.action,
      entryType: "rate_limit",
      clientKeyHash: storedClientKeyHash,
      rateLimitKey,
      expiresAt: new Date(now + Math.max(perClientWindowMs, globalWindowMs)).toISOString(),
    });
  });
};
