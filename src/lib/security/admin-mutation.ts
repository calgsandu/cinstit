import { createHash } from "node:crypto";
import { headers } from "next/headers";

type LogStatus = "success" | "error";

type GuardLogMeta = Record<string, unknown>;

type GuardLogFn = (action: string, status: LogStatus, meta?: GuardLogMeta) => void;
type GuardAuthorizeFn = (input: MutationInput) => Promise<unknown> | unknown;

type IdempotentEntry = {
  expiresAt: number;
  result: unknown;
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

type MutationInput = {
  action: string;
  payload?: unknown;
  rateLimitKey?: string;
};

const DEFAULT_MAX_PAYLOAD_BYTES = 512 * 1024;
const DEFAULT_IDEMPOTENCY_WINDOW_MS = 60_000;
const DEFAULT_PER_CLIENT_WINDOW_MS = 60_000;
const DEFAULT_PER_CLIENT_MAX = 30;
const DEFAULT_GLOBAL_WINDOW_MS = 60_000;
const DEFAULT_GLOBAL_MAX = 120;

const normalizeHost = (value: string | null) => {
  if (!value) {
    return "";
  }
  return value.split(",")[0]?.trim().toLowerCase() ?? "";
};

const trimWindow = (timestamps: number[], windowStart: number) =>
  timestamps.filter((timestamp) => timestamp > windowStart);

const stringifyForHash = (value: unknown) => {
  if (value === undefined) {
    return "undefined";
  }
  const serialized = JSON.stringify(value);
  return serialized === undefined ? "undefined" : serialized;
};

export const createAdminMutationGuard = (config: GuardConfig) => {
  const recentResults = new Map<string, IdempotentEntry>();
  const submissionsInFlight = new Set<string>();
  const perClientActionRequests = new Map<string, number[]>();
  const globalActionRequests = new Map<string, number[]>();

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

  const getFingerprint = (action: string, payload: unknown) =>
    `${action}:${createHash("sha256").update(stringifyForHash(payload)).digest("hex")}`;

  const getClientKey = async () => {
    const requestHeaders = await headers();
    const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    const realIp = requestHeaders.get("x-real-ip")?.trim() ?? "unknown";
    const ip = forwardedFor !== "unknown" ? forwardedFor : realIp;
    const userAgent = requestHeaders.get("user-agent")?.trim() ?? "unknown";
    return `${ip}:${userAgent}`;
  };

  const enforceSameOrigin = async (action: string) => {
    const requestHeaders = await headers();
    const origin = requestHeaders.get("origin");
    const host = normalizeHost(requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host"));

    if (!origin) {
      if (process.env.NODE_ENV === "production") {
        log("originCheck", "error", {
          action,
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
      log("originCheck", "error", {
        action,
        reason: "invalid_origin_header",
        origin,
      });
      throw new Error("Cerere invalida. Antet de origine invalid.");
    }

    if (!originHost || !host || originHost !== host) {
      log("originCheck", "error", {
        action,
        reason: "origin_mismatch",
        originHost,
        host,
      });
      throw new Error("Cerere invalida dintr-o origine nepermisa.");
    }
  };

  const enforcePayloadSize = (action: string, payload: unknown) => {
    const maxPayloadBytes = config.maxPayloadBytes ?? DEFAULT_MAX_PAYLOAD_BYTES;
    let payloadBytes = 0;

    try {
      payloadBytes = Buffer.byteLength(stringifyForHash(payload), "utf8");
    } catch {
      throw new Error("Payload invalid.");
    }

    if (payloadBytes > maxPayloadBytes) {
      log("payloadLimit", "error", {
        action,
        maxPayloadBytes,
        payloadBytes,
      });
      throw new Error("Datele trimise sunt prea mari. Redu continutul si incearca din nou.");
    }
  };

  const enforceRateLimit = async (action: string, rateLimitKey?: string) => {
    const now = Date.now();
    const perClientWindowMs = config.perClientWindowMs ?? DEFAULT_PER_CLIENT_WINDOW_MS;
    const perClientMax = config.perClientMax ?? DEFAULT_PER_CLIENT_MAX;
    const globalWindowMs = config.globalWindowMs ?? DEFAULT_GLOBAL_WINDOW_MS;
    const globalMax = config.globalMax ?? DEFAULT_GLOBAL_MAX;

    const clientKey = await getClientKey();
    const scopedKey = `${action}:${rateLimitKey ?? "global"}`;

    const perClientMapKey = `${clientKey}:${scopedKey}`;
    const perClientWindowStart = now - perClientWindowMs;
    const perClientHistory = trimWindow(
      perClientActionRequests.get(perClientMapKey) ?? [],
      perClientWindowStart,
    );

    if (perClientHistory.length >= perClientMax) {
      log("rateLimit", "error", {
        action,
        type: "per_client",
        rateLimitKey: rateLimitKey ?? "global",
      });
      throw new Error("Prea multe operatiuni intr-un interval scurt. Incearca din nou.");
    }

    perClientHistory.push(now);
    perClientActionRequests.set(perClientMapKey, perClientHistory);

    const globalWindowStart = now - globalWindowMs;
    const globalHistory = trimWindow(globalActionRequests.get(scopedKey) ?? [], globalWindowStart);

    if (globalHistory.length >= globalMax) {
      log("rateLimit", "error", {
        action,
        type: "global",
        rateLimitKey: rateLimitKey ?? "global",
      });
      throw new Error("Operatiunea este limitata temporar. Incearca din nou in cateva momente.");
    }

    globalHistory.push(now);
    globalActionRequests.set(scopedKey, globalHistory);

    for (const [key, value] of perClientActionRequests.entries()) {
      if (!value.some((timestamp) => timestamp > perClientWindowStart)) {
        perClientActionRequests.delete(key);
      }
    }
    for (const [key, value] of globalActionRequests.entries()) {
      if (!value.some((timestamp) => timestamp > globalWindowStart)) {
        globalActionRequests.delete(key);
      }
    }
  };

  const cleanupIdempotency = () => {
    const now = Date.now();
    for (const [key, entry] of recentResults.entries()) {
      if (entry.expiresAt <= now) {
        recentResults.delete(key);
      }
    }
  };

  const enforce = async ({ action, payload, rateLimitKey }: MutationInput) => {
    await enforceSameOrigin(action);
    enforcePayloadSize(action, payload);
    await config.authorize?.({ action, payload, rateLimitKey });
    await enforceRateLimit(action, rateLimitKey);
  };

  const runIdempotent = async <T,>(
    { action, payload, rateLimitKey }: MutationInput,
    task: () => Promise<T>,
  ): Promise<T> => {
    await enforce({ action, payload, rateLimitKey });

    cleanupIdempotency();
    const fingerprint = getFingerprint(action, payload);
    const now = Date.now();
    const cached = recentResults.get(fingerprint);
    if (cached && cached.expiresAt > now) {
      return cached.result as T;
    }

    if (submissionsInFlight.has(fingerprint)) {
      throw new Error("Cererea este deja in procesare. Incearca din nou.");
    }

    submissionsInFlight.add(fingerprint);
    try {
      const result = await task();
      recentResults.set(fingerprint, {
        expiresAt: now + (config.idempotencyWindowMs ?? DEFAULT_IDEMPOTENCY_WINDOW_MS),
        result,
      });
      return result;
    } finally {
      submissionsInFlight.delete(fingerprint);
    }
  };

  return {
    log,
    enforce,
    runIdempotent,
  };
};
