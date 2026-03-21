import { createHash } from "node:crypto";
import { headers as nextHeaders } from "next/headers";
import { and, eq, gt, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jurnalMutatiiPublice } from "@/lib/db/schema";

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

export class PublicMutationError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "PublicMutationError";
    this.statusCode = statusCode;
  }
}

const normalizeHost = (value: string | null) =>
  value?.split(",")[0]?.trim().toLowerCase() ?? "";

const stringifyForHash = (value: unknown) => {
  if (value === undefined) {
    return "undefined";
  }

  const serialized = JSON.stringify(value);
  return serialized === undefined ? "undefined" : serialized;
};

const hashValue = (value: string) =>
  createHash("sha256").update(value).digest("hex");

const extractClientKeyHash = (requestHeaders: Headers) => {
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const realIp = requestHeaders.get("x-real-ip")?.trim() ?? "unknown";
  const ip = forwardedFor !== "unknown" ? forwardedFor : realIp;
  const userAgent = requestHeaders.get("user-agent")?.trim() ?? "unknown";
  return hashValue(`${ip}:${userAgent}`);
};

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
      throw new PublicMutationError(
        "Cerere invalida. Originea nu a putut fi verificata.",
        403,
      );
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
    throw new PublicMutationError("Cerere invalida. Antet de origine invalid.", 403);
  }

  if (!originHost || !host || originHost !== host) {
    log(action, "error", {
      reason: "origin_mismatch",
      originHost,
      host,
    });
    throw new PublicMutationError(
      "Cerere invalida dintr-o origine nepermisa.",
      403,
    );
  }
};

const enforcePayloadSize = (payload: unknown, config: GuardConfig, action: string, log: GuardLogFn) => {
  const maxPayloadBytes = config.maxPayloadBytes ?? DEFAULT_MAX_PAYLOAD_BYTES;
  let payloadBytes = 0;

  try {
    payloadBytes = Buffer.byteLength(stringifyForHash(payload), "utf8");
  } catch {
    throw new PublicMutationError("Payload invalid.");
  }

  if (payloadBytes > maxPayloadBytes) {
    log(action, "error", {
      reason: "payload_too_large",
      maxPayloadBytes,
      payloadBytes,
    });
    throw new PublicMutationError(
      "Datele trimise sunt prea mari. Redu continutul si incearca din nou.",
      413,
    );
  }
};

const releaseIdempotencyEntry = async (scope: string, action: string, fingerprint: string) => {
  await db
    .delete(jurnalMutatiiPublice)
    .where(
      and(
        eq(jurnalMutatiiPublice.scope, scope),
        eq(jurnalMutatiiPublice.action, action),
        eq(jurnalMutatiiPublice.entryType, "idempotency"),
        eq(jurnalMutatiiPublice.fingerprint, fingerprint),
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
  const clientKeyHash = extractClientKeyHash(requestHeaders);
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
      .delete(jurnalMutatiiPublice)
      .where(lte(jurnalMutatiiPublice.expiresAt, nowIso));

    if (fingerprint) {
      const inserted = await tx
        .insert(jurnalMutatiiPublice)
        .values({
          scope: config.scope,
          action: input.action,
          entryType: "idempotency",
          clientKeyHash,
          rateLimitKey,
          fingerprint,
          expiresAt: new Date(now + idempotencyWindowMs).toISOString(),
        })
        .onConflictDoNothing()
        .returning({ id: jurnalMutatiiPublice.id });

      if (inserted.length === 0) {
        log(input.action, "error", {
          reason: "duplicate_request",
          rateLimitKey,
        });
        throw new PublicMutationError(
          "Cererea este deja in procesare sau a fost deja trimisa recent. Incearca din nou in cateva momente.",
          409,
        );
      }
    }

    const perClientWindowStart = new Date(now - perClientWindowMs).toISOString();
    const globalWindowStart = new Date(now - globalWindowMs).toISOString();

    const [perClientCountRows, globalCountRows] = await Promise.all([
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(jurnalMutatiiPublice)
        .where(
          and(
            eq(jurnalMutatiiPublice.entryType, "rate_limit"),
            eq(jurnalMutatiiPublice.scope, config.scope),
            eq(jurnalMutatiiPublice.action, input.action),
            eq(jurnalMutatiiPublice.clientKeyHash, clientKeyHash),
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
            eq(jurnalMutatiiPublice.scope, config.scope),
            eq(jurnalMutatiiPublice.action, input.action),
            eq(jurnalMutatiiPublice.rateLimitKey, rateLimitKey),
            gt(jurnalMutatiiPublice.createdAt, globalWindowStart),
          ),
        ),
    ]);

    const perClientCount = Number(perClientCountRows[0]?.count ?? 0);
    if (perClientCount >= perClientMax) {
      log(input.action, "error", {
        reason: "per_client_rate_limited",
        rateLimitKey,
      });
      throw new PublicMutationError(
        "Prea multe operatiuni intr-un interval scurt. Incearca din nou.",
        429,
      );
    }

    const globalCount = Number(globalCountRows[0]?.count ?? 0);
    if (globalCount >= globalMax) {
      log(input.action, "error", {
        reason: "global_rate_limited",
        rateLimitKey,
      });
      throw new PublicMutationError(
        "Operatiunea este limitata temporar. Incearca din nou in cateva momente.",
        429,
      );
    }

    await tx.insert(jurnalMutatiiPublice).values({
      scope: config.scope,
      action: input.action,
      entryType: "rate_limit",
      clientKeyHash,
      rateLimitKey,
      expiresAt: new Date(now + Math.max(perClientWindowMs, globalWindowMs)).toISOString(),
    });
  });

  return { fingerprint };
};

export const createPublicMutationGuard = (config: GuardConfig) => {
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
    const guardState = await enforceWithHeaders(input, requestHeaders);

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

  const run = async <T,>(input: MutationInput, task: () => Promise<T>) => {
    const requestHeaders = await nextHeaders();
    return runWithHeaders(input, requestHeaders, task);
  };

  return {
    log,
    enforce,
    enforceWithHeaders,
    run,
    runWithHeaders,
  };
};
