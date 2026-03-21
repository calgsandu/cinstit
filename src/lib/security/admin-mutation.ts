import { createHash } from "node:crypto";
import { headers as nextHeaders } from "next/headers";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jurnalMutatiiAdmine } from "@/lib/db/schema";
import {
  getClientKeyHash,
  hashValue,
  normalizeHost,
} from "@/lib/security/client-request";

type LogStatus = "success" | "error";
type GuardLogMeta = Record<string, unknown>;
type GuardLogFn = (action: string, status: LogStatus, meta?: GuardLogMeta) => void;
type GuardAuthorizeFn = (input: MutationInput) => Promise<unknown> | unknown;

type MutationInput = {
  action: string;
  payload?: unknown;
  rateLimitKey?: string;
  idempotencyKey?: string | null;
};

type GuardConfig = {
  scope: string;
  maxPayloadBytes?: number;
  idempotencyWindowMs?: number;
  perClientWindowMs?: number;
  perClientMax?: number;
  globalWindowMs?: number;
  globalMax?: number;
  log?: GuardLogFn;
  authorize?: GuardAuthorizeFn;
};

const DEFAULT_MAX_PAYLOAD_BYTES = 512 * 1024;
const DEFAULT_IDEMPOTENCY_WINDOW_MS = 60_000;
const DEFAULT_PER_CLIENT_WINDOW_MS = 60_000;
const DEFAULT_PER_CLIENT_MAX = 30;
const DEFAULT_GLOBAL_WINDOW_MS = 60_000;
const DEFAULT_GLOBAL_MAX = 120;

const stringifyForHash = (value: unknown) => {
  if (value === undefined) {
    return "undefined";
  }

  const serialized = JSON.stringify(value);
  return serialized === undefined ? "undefined" : serialized;
};

const getFingerprint = (action: string, payload: unknown) =>
  `${action}:${createHash("sha256").update(stringifyForHash(payload)).digest("hex")}`;

const enforceSameOrigin = (requestHeaders: Headers, action: string, log: GuardLogFn) => {
  const origin = requestHeaders.get("origin");
  const host = normalizeHost(
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"),
  );

  if (!origin) {
    if (process.env.NODE_ENV === "production") {
      log(action, "error", {
        reason: "missing_origin",
      });
      throw new Error("Cerere invalida. Originea nu a putut fi verificata.");
    }
    return;
  }

  let originHost = "";
  try {
    originHost = normalizeHost(new URL(origin).host);
  } catch {
    log(action, "error", {
      reason: "invalid_origin_header",
      origin,
    });
    throw new Error("Cerere invalida. Antet de origine invalid.");
  }

  if (!originHost || !host || originHost !== host) {
    log(action, "error", {
      reason: "origin_mismatch",
      originHost,
      host,
    });
    throw new Error("Cerere invalida dintr-o origine nepermisa.");
  }
};

const enforcePayloadSize = (payload: unknown, config: GuardConfig, action: string, log: GuardLogFn) => {
  const maxPayloadBytes = config.maxPayloadBytes ?? DEFAULT_MAX_PAYLOAD_BYTES;
  let payloadBytes = 0;

  try {
    payloadBytes = Buffer.byteLength(stringifyForHash(payload), "utf8");
  } catch {
    throw new Error("Payload invalid.");
  }

  if (payloadBytes > maxPayloadBytes) {
    log(action, "error", {
      reason: "payload_too_large",
      maxPayloadBytes,
      payloadBytes,
    });
    throw new Error("Datele trimise sunt prea mari. Redu continutul si incearca din nou.");
  }
};

const releaseIdempotencyEntry = async (scope: string, action: string, fingerprint: string) => {
  await db
    .delete(jurnalMutatiiAdmine)
    .where(
      and(
        eq(jurnalMutatiiAdmine.scope, scope),
        eq(jurnalMutatiiAdmine.action, action),
        eq(jurnalMutatiiAdmine.entryType, "idempotency"),
        eq(jurnalMutatiiAdmine.fingerprint, fingerprint),
      ),
    );
};

const performGuards = async (
  config: GuardConfig,
  input: MutationInput,
  requestHeaders: Headers,
  log: GuardLogFn,
) => {
  enforceSameOrigin(requestHeaders, input.action, log);
  enforcePayloadSize(input.payload, config, input.action, log);
  await config.authorize?.(input);

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const clientKeyHash = getClientKeyHash(requestHeaders);
  const storedClientKeyHash = clientKeyHash ?? hashValue("missing-trusted-client-ip");
  const rateLimitKey = input.rateLimitKey ?? "global";
  const perClientWindowMs = config.perClientWindowMs ?? DEFAULT_PER_CLIENT_WINDOW_MS;
  const perClientMax = config.perClientMax ?? DEFAULT_PER_CLIENT_MAX;
  const globalWindowMs = config.globalWindowMs ?? DEFAULT_GLOBAL_WINDOW_MS;
  const globalMax = config.globalMax ?? DEFAULT_GLOBAL_MAX;
  const idempotencyWindowMs = config.idempotencyWindowMs ?? DEFAULT_IDEMPOTENCY_WINDOW_MS;
  const fingerprint = input.idempotencyKey
    ? hashValue(`${input.action}:${input.idempotencyKey}`)
    : null;

  await db.transaction(async (tx) => {
    await tx
      .delete(jurnalMutatiiAdmine)
      .where(lte(jurnalMutatiiAdmine.expiresAt, nowIso));

    if (fingerprint) {
      const inserted = await tx
        .insert(jurnalMutatiiAdmine)
        .values({
          scope: config.scope,
          action: input.action,
          entryType: "idempotency",
          clientKeyHash: storedClientKeyHash,
          rateLimitKey,
          fingerprint,
          expiresAt: new Date(now + idempotencyWindowMs).toISOString(),
        })
        .onConflictDoNothing()
        .returning({ id: jurnalMutatiiAdmine.id });

      if (inserted.length === 0) {
        log(input.action, "error", {
          reason: "duplicate_request",
          rateLimitKey,
        });
        throw new Error("Cererea este deja in procesare sau a fost deja trimisa recent. Incearca din nou in cateva momente.");
      }
    }

    const perClientWindowStart = new Date(now - perClientWindowMs).toISOString();
    const globalWindowStart = new Date(now - globalWindowMs).toISOString();

    const [perClientCountRows, globalCountRows] = await Promise.all([
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(jurnalMutatiiAdmine)
        .where(
          and(
            eq(jurnalMutatiiAdmine.entryType, "rate_limit"),
            eq(jurnalMutatiiAdmine.scope, config.scope),
            eq(jurnalMutatiiAdmine.action, input.action),
            eq(jurnalMutatiiAdmine.clientKeyHash, storedClientKeyHash),
            eq(jurnalMutatiiAdmine.rateLimitKey, rateLimitKey),
            gt(jurnalMutatiiAdmine.createdAt, perClientWindowStart),
          ),
        ),
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(jurnalMutatiiAdmine)
        .where(
          and(
            eq(jurnalMutatiiAdmine.entryType, "rate_limit"),
            eq(jurnalMutatiiAdmine.scope, config.scope),
            eq(jurnalMutatiiAdmine.action, input.action),
            eq(jurnalMutatiiAdmine.rateLimitKey, rateLimitKey),
            gt(jurnalMutatiiAdmine.createdAt, globalWindowStart),
          ),
        ),
    ]);

    if (clientKeyHash) {
      const perClientCount = Number(perClientCountRows[0]?.count ?? 0);
      if (perClientCount >= perClientMax) {
        log(input.action, "error", {
          reason: "per_client_rate_limited",
          rateLimitKey,
        });
        throw new Error("Prea multe operatiuni intr-un interval scurt. Incearca din nou.");
      }
    }

    const globalCount = Number(globalCountRows[0]?.count ?? 0);
    if (globalCount >= globalMax) {
      log(input.action, "error", {
        reason: "global_rate_limited",
        rateLimitKey,
      });
      throw new Error("Operatiunea este limitata temporar. Incearca din nou in cateva momente.");
    }

    await tx.insert(jurnalMutatiiAdmine).values({
      scope: config.scope,
      action: input.action,
      entryType: "rate_limit",
      clientKeyHash: storedClientKeyHash,
      rateLimitKey,
      expiresAt: new Date(now + Math.max(perClientWindowMs, globalWindowMs)).toISOString(),
    });
  });

  return { fingerprint };
};

export const createAdminMutationGuard = (config: GuardConfig) => {
  const log: GuardLogFn =
    config.log ??
    ((action, status, meta) => {
      const payload = {
        scope: config.scope,
        action,
        status,
        at: new Date().toISOString(),
        ...meta,
      };

      if (status === "error") {
        console.error(payload);
      } else {
        console.info(payload);
      }
    });

  const enforceWithHeaders = async (input: MutationInput, requestHeaders: Headers) =>
    performGuards(config, input, requestHeaders, log);

  const enforce = async (input: MutationInput) => {
    const requestHeaders = await nextHeaders();
    await enforceWithHeaders(input, requestHeaders);
  };

  const runWithHeaders = async <T,>(
    input: MutationInput,
    requestHeaders: Headers,
    task: () => Promise<T>,
  ) => {
    const guardState = await enforceWithHeaders(
      {
        ...input,
        idempotencyKey:
          input.idempotencyKey ?? getFingerprint(input.action, input.payload),
      },
      requestHeaders,
    );

    try {
      const result = await task();
      log(input.action, "success", {
        rateLimitKey: input.rateLimitKey ?? "global",
      });
      return result;
    } catch (error) {
      if (guardState.fingerprint) {
        await releaseIdempotencyEntry(config.scope, input.action, guardState.fingerprint);
      }
      throw error;
    }
  };

  const runIdempotent = async <T,>(input: MutationInput, task: () => Promise<T>) => {
    const requestHeaders = await nextHeaders();
    return runWithHeaders(input, requestHeaders, task);
  };

  return {
    log,
    enforce,
    enforceWithHeaders,
    runIdempotent,
    runWithHeaders,
  };
};
