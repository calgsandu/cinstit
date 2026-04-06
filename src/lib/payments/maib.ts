import {
  createHash,
  createHmac,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { z } from "zod";

const MAIB_API_BASE_URL =
  process.env.MAIB_API_BASE_URL?.trim() || "https://api.maibmerchants.md/v1";
const MAIB_DEFAULT_PAY_URL_HOSTS = ["maib.ecommerce.md"] as const;

const MAIB_SUPPORTED_CURRENCIES = ["MDL", "EUR", "USD"] as const;
const MAIB_GATEWAY_STATUSES = [
  "OK",
  "FAILED",
  "CREATED",
  "PENDING",
  "DECLINED",
  "TIMEOUT",
] as const;
const MAIB_REFUND_STATUSES = ["OK", "REVERSED"] as const;
const MAIB_THREE_DS_STATUSES = [
  "AUTHENTICATED",
  "NOT_AUTHENTICATED",
  "UNAVAILABLE",
  "ATTEMPTED",
  "REJECTED",
  "SKIPPED",
  "NOTPARTICIPATED",
] as const;
const MAIB_STORED_PAYLOAD_MAX_BYTES = 8 * 1024;
const MAIB_DEFAULT_PAYLOAD_RETENTION_DAYS = 30;
const CALLBACK_IP_POLICIES = ["enforce", "signature_only"] as const;

const uuidSchema = z.string().uuid();
const ipv4Schema = z
  .string()
  .regex(
    /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/,
    "Expected an IPv4 address",
  );
const currencySchema = z.enum(MAIB_SUPPORTED_CURRENCIES);
const gatewayStatusSchema = z.enum(MAIB_GATEWAY_STATUSES);
const refundStatusSchema = z.enum(MAIB_REFUND_STATUSES);
const threeDsStatusSchema = z.enum(MAIB_THREE_DS_STATUSES);
const billerExpirySchema = z.string().regex(/^(0[1-9]|1[0-2])\d{2}$/);
const maskedCardNumberSchema = z
  .string()
  .trim()
  .min(12)
  .max(32)
  .regex(/^[0-9*]+$/);
const boundedText = (max: number) => z.string().trim().min(1).max(max);

const parsePositiveInteger = (value: string | undefined, fallback: number) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

const maibErrorSchema = z.object({
  errorCode: z.string(),
  errorMessage: z.string(),
  errorArgs: z.record(z.string(), z.unknown()).optional(),
});

const maibBaseResponseSchema = z.object({
  ok: z.boolean(),
  errors: z.array(maibErrorSchema).optional(),
});

const maibTokenResponseSchema = maibBaseResponseSchema.extend({
  result: z
    .object({
      accessToken: z.string(),
      expiresIn: z.number().int().positive(),
      refreshToken: z.string(),
      refreshExpiresIn: z.number().int().positive(),
      tokenType: z.string(),
    })
    .optional(),
});

const maibPayInitResponseSchema = maibBaseResponseSchema.extend({
  result: z
    .object({
      payId: uuidSchema,
      orderId: uuidSchema.nullable().optional(),
      payUrl: z.string().url(),
    })
    .optional(),
});

const maibPayInfoResponseSchema = maibBaseResponseSchema.extend({
  result: z
    .object({
      payId: uuidSchema,
      orderId: uuidSchema.nullable().optional(),
      billerId: uuidSchema.nullable().optional(),
      billerExpiry: billerExpirySchema.nullable().optional(),
      status: gatewayStatusSchema,
      statusCode: boundedText(16).nullable().optional(),
      statusMessage: boundedText(255).nullable().optional(),
      threeDs: threeDsStatusSchema.nullable().optional(),
      rrn: boundedText(32).nullable().optional(),
      approval: boundedText(32).nullable().optional(),
      cardNumber: maskedCardNumberSchema.nullable().optional(),
      amount: z.coerce.number().finite().nonnegative(),
      confirmAmount: z.coerce.number().nullable().optional(),
      refundAmount: z.coerce.number().nullable().optional(),
      currency: currencySchema,
      description: z.string().trim().max(124).nullable().optional(),
      clientIp: ipv4Schema.nullable().optional(),
      clientName: z.string().trim().max(128).nullable().optional(),
      email: z.string().trim().email().max(40).nullable().optional(),
      phone: z.string().trim().max(40).nullable().optional(),
      delivery: z.coerce.number().nullable().optional(),
      items: z
        .array(
          z.object({
            id: z.string().trim().max(36).nullable().optional(),
            name: z.string().trim().max(128).nullable().optional(),
            price: z.coerce.number().nullable().optional(),
            quantity: z.coerce.number().int().nullable().optional(),
            total: z.coerce.number().nullable().optional(),
          }),
        )
        .optional(),
    })
    .optional(),
});

const maibRefundResponseSchema = maibBaseResponseSchema.extend({
  result: z
    .object({
      payId: uuidSchema,
      orderId: uuidSchema.nullable().optional(),
      status: refundStatusSchema,
      statusCode: boundedText(16).nullable().optional(),
      statusMessage: boundedText(255).nullable().optional(),
      refundAmount: z.coerce.number().finite().positive(),
    })
    .optional(),
});

const maibCallbackPayloadSchema = z.object({
  result: z.object({
    payId: uuidSchema,
    orderId: uuidSchema.optional(),
    status: gatewayStatusSchema,
    statusCode: boundedText(16).optional(),
    statusMessage: boundedText(255).optional(),
    threeDs: threeDsStatusSchema.optional(),
    rrn: boundedText(32).optional(),
    approval: boundedText(32).optional(),
    cardNumber: maskedCardNumberSchema.optional(),
    amount: z.coerce.number().finite().positive(),
    currency: currencySchema,
    billerId: uuidSchema.optional(),
    billerExpiry: billerExpirySchema.optional(),
  }),
  signature: z.string().trim().min(20).max(255),
});

type MaibTokenResponse = z.infer<typeof maibTokenResponseSchema>;
export type MaibPayInfoResponse = z.infer<typeof maibPayInfoResponseSchema>;
export type MaibRefundResponse = z.infer<typeof maibRefundResponseSchema>;
export type MaibCallbackPayload = z.infer<typeof maibCallbackPayloadSchema>;

export type MaibGatewayStatus = (typeof MAIB_GATEWAY_STATUSES)[number];
export type MaibRefundStatus = (typeof MAIB_REFUND_STATUSES)[number];
export type MaibCallbackIpPolicy = (typeof CALLBACK_IP_POLICIES)[number];
export type MaibGatewayUpdateNote =
  | "payment_not_found"
  | "duplicate_event"
  | "mismatch"
  | "provider_pay_id_conflict"
  | "terminal_conflict"
  | "ignored_regression"
  | "paid"
  | "cancelled"
  | "updated";

export type InternalPaymentStatus =
  | "initiata"
  | "in_asteptare"
  | "procesare"
  | "autorizata"
  | "reusita"
  | "anulata"
  | "esuat"
  | "expirata"
  | "rambursata"
  | "partial_rambursata"
  | "suspecta";

export class MaibApiError extends Error {
  readonly httpStatus: number;
  readonly maibErrorCode?: string;
  readonly details?: unknown;
  readonly recoverable: boolean;
  readonly safeToReleaseReservation: boolean;

  constructor(options: {
    message: string;
    httpStatus: number;
    maibErrorCode?: string;
    details?: unknown;
    recoverable?: boolean;
    safeToReleaseReservation?: boolean;
  }) {
    super(options.message);
    this.name = "MaibApiError";
    this.httpStatus = options.httpStatus;
    this.maibErrorCode = options.maibErrorCode;
    this.details = options.details;
    this.recoverable = options.recoverable ?? false;
    this.safeToReleaseReservation = options.safeToReleaseReservation ?? false;
  }
}

type AccessTokenState = {
  accessToken: string;
  accessTokenExpiresAt: number;
  refreshToken: string;
  refreshTokenExpiresAt: number;
  tokenType: string;
};

let tokenState: AccessTokenState | null = null;
let tokenPromise: Promise<AccessTokenState> | null = null;

const toBaseUrl = (baseUrl?: string) => {
  const value = baseUrl?.trim() || MAIB_API_BASE_URL;
  return value.endsWith("/") ? value.slice(0, -1) : value;
};

const getMaibProjectCredentials = () => {
  const projectId = process.env.MAIB_PROJECT_ID?.trim();
  const projectSecret = process.env.MAIB_PROJECT_SECRET?.trim();
  if (!projectId || !projectSecret) {
    throw new Error(
      "Configurația MAIB lipsește. Setează MAIB_PROJECT_ID și MAIB_PROJECT_SECRET.",
    );
  }

  return { projectId, projectSecret };
};

export const getMaibSignatureKey = () => {
  const signatureKey = process.env.MAIB_SIGNATURE_KEY?.trim();
  if (!signatureKey) {
    throw new Error("Configurația MAIB lipsește. Setează MAIB_SIGNATURE_KEY.");
  }
  return signatureKey;
};

export const getAllowedMaibPayUrlHosts = () => {
  const configuredHosts = process.env.MAIB_PAY_URL_ALLOWED_HOSTS?.trim();
  if (!configuredHosts) {
    return [...MAIB_DEFAULT_PAY_URL_HOSTS];
  }

  return configuredHosts
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
};

export const getMaibPayloadRetentionDays = () =>
  parsePositiveInteger(
    process.env.MAIB_RAW_PAYLOAD_RETENTION_DAYS,
    MAIB_DEFAULT_PAYLOAD_RETENTION_DAYS,
  );

const maskEmailForStorage = (value: string) => {
  const [localPart, domain] = value.split("@");
  if (!localPart || !domain) {
    return "[redacted-email]";
  }

  const visibleLocal = localPart.slice(0, 2);
  return `${visibleLocal}${"*".repeat(Math.max(localPart.length - visibleLocal.length, 1))}@${domain}`;
};

const maskPhoneForStorage = (value: string) => {
  const trimmed = value.trim();
  if (trimmed.length <= 4) {
    return "[redacted-phone]";
  }

  return `${trimmed.slice(0, 3)}${"*".repeat(Math.max(trimmed.length - 5, 1))}${trimmed.slice(-2)}`;
};

const truncateStringForStorage = (value: string, maxLength = 512) =>
  value.length > maxLength ? `${value.slice(0, maxLength)}...[truncated]` : value;

const sanitizeMaibPayloadValue = (value: unknown, parentKey?: string): unknown => {
  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeMaibPayloadValue(entry));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, child]) => [
        key,
        sanitizeMaibPayloadValue(child, key),
      ]),
    );
  }

  if (typeof value !== "string") {
    return value;
  }

  const normalizedKey = parentKey?.toLowerCase() ?? "";
  if (
    normalizedKey === "signature" ||
    normalizedKey === "callbacksignature" ||
    normalizedKey === "accesstoken" ||
    normalizedKey === "refreshtoken" ||
    normalizedKey === "projectsecret" ||
    normalizedKey === "authorization"
  ) {
    return `[redacted:${createHash("sha256").update(value).digest("hex")}]`;
  }

  if (normalizedKey === "email") {
    return maskEmailForStorage(value);
  }

  if (normalizedKey === "phone") {
    return maskPhoneForStorage(value);
  }

  return truncateStringForStorage(value);
};

export const hashMaibSignatureForStorage = (signature: string) =>
  createHash("sha256").update(signature).digest("hex");

export const serializeMaibPayloadForStorage = (input: unknown) => {
  const raw =
    typeof input === "string"
      ? input
      : JSON.stringify(input, (_key, value) =>
          typeof value === "bigint" ? value.toString() : value,
        );

  const parsed =
    typeof input === "string"
      ? (() => {
          try {
            return JSON.parse(input) as unknown;
          } catch {
            return input;
          }
        })()
      : input;

  const sanitized = {
    payloadHash: createHash("sha256").update(raw).digest("hex"),
    data: sanitizeMaibPayloadValue(parsed),
  };

  const serialized = JSON.stringify(sanitized);
  if (Buffer.byteLength(serialized, "utf8") <= MAIB_STORED_PAYLOAD_MAX_BYTES) {
    return serialized;
  }

  return JSON.stringify({
    payloadHash: sanitized.payloadHash,
    truncated: true,
    preview: truncateStringForStorage(serialized, 1024),
  });
};

export const assessMaibPaymentMatch = (args: {
  expectedAmount: number;
  expectedCurrency: string | null | undefined;
  expectedOrderId: string | null | undefined;
  receivedAmount: number;
  receivedCurrency: string;
  receivedOrderId?: string | null;
}) => {
  const currencyMatches = args.expectedCurrency === args.receivedCurrency;
  const orderMatches =
    !args.expectedOrderId || args.expectedOrderId === args.receivedOrderId;
  const amountMatches = Math.abs(args.expectedAmount - args.receivedAmount) < 0.001;

  return {
    amountMatches,
    currencyMatches,
    orderMatches,
    shouldFlagMismatch: !currencyMatches || !orderMatches || !amountMatches,
  };
};

export const shouldIgnoreMaibStatusRegression = (args: {
  currentStatus: InternalPaymentStatus;
  nextStatus: InternalPaymentStatus;
}) => args.currentStatus === "reusita" && args.nextStatus !== "reusita";

export const getMaibCallbackAcknowledgement = (args: {
  status: InternalPaymentStatus;
  note: MaibGatewayUpdateNote | string;
}) => {
  if (
    args.note === "duplicate_event" ||
    args.note === "ignored_regression" ||
    args.note === "mismatch" ||
    args.note === "provider_pay_id_conflict" ||
    args.note === "terminal_conflict"
  ) {
    return { ok: true as const, status: 200, message: null };
  }

  if (args.note === "payment_not_found") {
    return {
      ok: false as const,
      status: 503,
      message: "Plata nu a putut fi reconciliata local.",
    };
  }

  if (args.status === "suspecta") {
    return {
      ok: false as const,
      status: 409,
      message: "Callback-ul MAIB intra in conflict cu starea locala a platii.",
    };
  }

  return { ok: true as const, status: 200, message: null };
};

export const assessMaibRefundEligibility = (args: {
  providerPayId?: string | null;
  paymentStatus?: InternalPaymentStatus | null;
  paymentAmount: number;
  requestedAmount?: number | null;
  alreadyRefundedAmount?: number | null;
}) => {
  if (!args.providerPayId) {
    return {
      eligible: false as const,
      reason: "missing_provider_pay_id" as const,
      refundAmount: null,
    };
  }

  if (args.paymentStatus === "rambursata") {
    return {
      eligible: false as const,
      reason: "already_refunded" as const,
      refundAmount: null,
    };
  }

  if (args.paymentStatus !== "reusita" && args.paymentStatus !== "partial_rambursata") {
    return {
      eligible: false as const,
      reason: "payment_not_captured" as const,
      refundAmount: null,
    };
  }

  const normalizedPaymentAmount = Number(args.paymentAmount);
  if (!Number.isFinite(normalizedPaymentAmount) || normalizedPaymentAmount <= 0) {
    return {
      eligible: false as const,
      reason: "invalid_payment_amount" as const,
      refundAmount: null,
    };
  }

  const alreadyRefunded =
    Math.max(0, Math.round(Number(args.alreadyRefundedAmount ?? 0) * 100) / 100);
  const remainingAmount =
    Math.round((normalizedPaymentAmount - alreadyRefunded) * 100) / 100;

  if (remainingAmount <= 0.001) {
    return {
      eligible: false as const,
      reason: "already_refunded" as const,
      refundAmount: null,
    };
  }

  const normalizedRefundAmount =
    args.requestedAmount === undefined || args.requestedAmount === null
      ? remainingAmount
      : Number(args.requestedAmount);

  if (!Number.isFinite(normalizedRefundAmount) || normalizedRefundAmount <= 0) {
    return {
      eligible: false as const,
      reason: "invalid_refund_amount" as const,
      refundAmount: null,
    };
  }

  const roundedRefundAmount = Math.round(normalizedRefundAmount * 100) / 100;
  if (roundedRefundAmount - remainingAmount > 0.001) {
    return {
      eligible: false as const,
      reason: "refund_amount_exceeds_payment" as const,
      refundAmount: null,
    };
  }

  return {
    eligible: true as const,
    reason: null,
    refundAmount: roundedRefundAmount,
  };
};

export const isSuccessfulMaibRefundStatus = (status: MaibRefundStatus) => status === "OK";

export const isRetryableMaibEventProcessingNote = (note?: string | null) =>
  note === "payment_not_found";

export const getMaibCallbackIpPolicy = (): MaibCallbackIpPolicy => {
  const explicit = process.env.MAIB_CALLBACK_IP_POLICY?.trim().toLowerCase();
  if (explicit && CALLBACK_IP_POLICIES.includes(explicit as MaibCallbackIpPolicy)) {
    return explicit as MaibCallbackIpPolicy;
  }

  const legacy = process.env.MAIB_ENFORCE_CALLBACK_IPS?.trim().toLowerCase();
  if (legacy === "true") {
    return "enforce";
  }
  if (legacy === "false") {
    return "signature_only";
  }

  return process.env.NODE_ENV === "production" ? "enforce" : "signature_only";
};

export const getAllowedMaibCallbackIps = () => {
  const allowedIpsRaw = process.env.MAIB_CALLBACK_IP_ALLOWLIST?.trim();
  return allowedIpsRaw
    ? allowedIpsRaw.split(",").map((entry) => entry.trim()).filter(Boolean)
    : [...MAIB_DOCUMENTED_CALLBACK_IPS];
};

export const isAllowedMaibCallbackIp = (args: {
  sourceIp?: string | null;
  policy: MaibCallbackIpPolicy;
  allowedIps?: readonly string[];
}) => {
  if (args.policy === "signature_only") {
    return true;
  }

  if (!args.sourceIp) {
    return false;
  }

  const allowedIps = args.allowedIps ?? MAIB_DOCUMENTED_CALLBACK_IPS;
  return allowedIps.includes(args.sourceIp);
};

const formatMaibErrorMessage = (
  payload: z.infer<typeof maibBaseResponseSchema> | null,
  fallback: string,
) => {
  const firstError = payload?.errors?.[0];
  if (!firstError) return fallback;
  return `${firstError.errorCode}: ${firstError.errorMessage}`;
};

export const shouldReleaseReservationForMaibFailure = (args: {
  path: string;
  httpStatus: number;
  payload: z.infer<typeof maibBaseResponseSchema> | null;
}) => {
  if (args.httpStatus >= 400 && args.httpStatus < 500) {
    return true;
  }

  const normalizedPath = args.path.startsWith("/") ? args.path : `/${args.path}`;
  const firstError = args.payload?.errors?.[0];
  const normalizedError = `${firstError?.errorCode ?? ""} ${
    firstError?.errorMessage ?? ""
  }`.toLowerCase();

  if (
    normalizedPath.startsWith("/pay-info/") &&
    args.payload?.ok === false &&
    (normalizedError.includes("payment is not active") ||
      normalizedError.includes("payment_not_active") ||
      normalizedError.includes("not active"))
  ) {
    return true;
  }

  return normalizedPath === "/pay" && args.payload?.ok === false;
};

export const isAllowedMaibPayUrl = (args: {
  payUrl: string;
  allowedHosts?: readonly string[];
}) => {
  let parsed: URL;
  try {
    parsed = new URL(args.payUrl);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  const allowedHosts = args.allowedHosts ?? getAllowedMaibPayUrlHosts();
  return allowedHosts.some((allowedHost) => {
    const normalizedAllowedHost = allowedHost.toLowerCase();
    return (
      hostname === normalizedAllowedHost ||
      hostname.endsWith(`.${normalizedAllowedHost}`)
    );
  });
};

export const assertAllowedMaibPayUrl = (payUrl: string) => {
  if (
    isAllowedMaibPayUrl({
      payUrl,
    })
  ) {
    return payUrl;
  }

  throw new MaibApiError({
    message: "MAIB a returnat un payUrl cu host neautorizat.",
    httpStatus: 502,
    recoverable: false,
    safeToReleaseReservation: false,
    details: { payUrl },
  });
};

const parseResponseJson = async (response: Response) => {
  const text = await response.text();
  if (!text.trim()) {
    return null;
  }

  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new MaibApiError({
      message: "Răspuns invalid primit de la MAIB.",
      httpStatus: response.status,
      recoverable: response.status >= 500,
    });
  }
};

const mapTokenState = (payload: MaibTokenResponse): AccessTokenState => {
  if (!payload.ok || !payload.result) {
    throw new MaibApiError({
      message: formatMaibErrorMessage(payload, "MAIB a refuzat autentificarea."),
      httpStatus: 401,
      maibErrorCode: payload.errors?.[0]?.errorCode,
      details: payload,
      safeToReleaseReservation: false,
    });
  }

  const now = Date.now();
  return {
    accessToken: payload.result.accessToken,
    accessTokenExpiresAt: now + payload.result.expiresIn * 1000,
    refreshToken: payload.result.refreshToken,
    refreshTokenExpiresAt: now + payload.result.refreshExpiresIn * 1000,
    tokenType: payload.result.tokenType,
  };
};

const requestTokenWithCredentials = async (): Promise<AccessTokenState> => {
  const credentials = getMaibProjectCredentials();
  const response = await fetch(`${toBaseUrl()}/generate-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(credentials),
    cache: "no-store",
  });

  const payload = maibTokenResponseSchema.parse(await parseResponseJson(response));
  if (!response.ok) {
    throw new MaibApiError({
      message: formatMaibErrorMessage(payload, "Autentificarea MAIB a eșuat."),
      httpStatus: response.status,
      maibErrorCode: payload.errors?.[0]?.errorCode,
      details: payload,
      safeToReleaseReservation: false,
      recoverable: response.status >= 500,
    });
  }

  return mapTokenState(payload);
};

const requestTokenWithRefresh = async (refreshToken: string): Promise<AccessTokenState> => {
  const response = await fetch(`${toBaseUrl()}/generate-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });

  const payload = maibTokenResponseSchema.parse(await parseResponseJson(response));
  if (!response.ok) {
    throw new MaibApiError({
      message: formatMaibErrorMessage(payload, "Refresh token-ul MAIB a eșuat."),
      httpStatus: response.status,
      maibErrorCode: payload.errors?.[0]?.errorCode,
      details: payload,
      safeToReleaseReservation: false,
      recoverable: response.status >= 500,
    });
  }

  return mapTokenState(payload);
};

const loadAccessToken = async (): Promise<AccessTokenState> => {
  const now = Date.now();
  if (tokenState && tokenState.accessTokenExpiresAt - 15_000 > now) {
    return tokenState;
  }

  if (tokenPromise) {
    return tokenPromise;
  }

  tokenPromise = (async () => {
    try {
      if (tokenState && tokenState.refreshTokenExpiresAt - 15_000 > now) {
        tokenState = await requestTokenWithRefresh(tokenState.refreshToken);
        return tokenState;
      }

      tokenState = await requestTokenWithCredentials();
      return tokenState;
    } finally {
      tokenPromise = null;
    }
  })();

  return tokenPromise;
};

const maibRequest = async <Schema extends z.ZodTypeAny>({
  path,
  method,
  schema,
  body,
  headers,
  retryOnUnauthorized = true,
}: {
  path: string;
  method: "GET" | "POST" | "DELETE";
  schema: Schema;
  body?: unknown;
  headers?: HeadersInit;
  retryOnUnauthorized?: boolean;
}): Promise<z.infer<Schema>> => {
  const access = await loadAccessToken();
  const url = `${toBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const response = await fetch(url, {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `${access.tokenType} ${access.accessToken}`,
      ...(method === "GET" ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    cache: "no-store",
  });

  if (response.status === 401 && retryOnUnauthorized) {
    tokenState = null;
    return maibRequest({
      path,
      method,
      schema,
      body,
      headers,
      retryOnUnauthorized: false,
    });
  }

  const json = await parseResponseJson(response);
  const payload = schema.parse(json);
  const basePayload = maibBaseResponseSchema.safeParse(payload);
  const maibBasePayload = basePayload.success ? basePayload.data : null;
  if (!response.ok || (basePayload.success && basePayload.data.ok === false)) {
    const fallbackMessage =
      method === "GET"
        ? "MAIB nu a putut returna informația de plată."
        : "MAIB nu a putut procesa cererea de plată.";

    throw new MaibApiError({
      message: formatMaibErrorMessage(maibBasePayload, fallbackMessage),
      httpStatus: response.status,
      maibErrorCode: maibBasePayload?.errors?.[0]?.errorCode,
      details: payload,
      safeToReleaseReservation: shouldReleaseReservationForMaibFailure({
        path,
        httpStatus: response.status,
        payload: maibBasePayload,
      }),
      recoverable: response.status >= 500 || response.status === 429 || response.status === 503,
    });
  }

  return payload;
};

export type MaibPayItemInput = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

export type CreateMaibDirectPaymentInput = {
  clientIp: string;
  amount: number;
  currency: "MDL" | "EUR" | "USD";
  language: "ro" | "en" | "ru";
  description?: string | null;
  clientName?: string | null;
  email?: string | null;
  phone?: string | null;
  orderId: string;
  delivery?: number;
  items?: MaibPayItemInput[];
  callbackUrl: string;
  okUrl: string;
  failUrl: string;
};

export type CreateMaibRefundInput = {
  payId: string;
  refundAmount?: number;
};

const maibPayItemInputSchema = z.object({
  id: z.string().trim().min(1).max(36),
  name: z.string().trim().min(1).max(128),
  price: z.coerce.number().finite().nonnegative(),
  quantity: z.coerce.number().int().positive(),
});

const nullableTrimmedString = (schema: z.ZodString) =>
  schema.nullable().optional().transform((value) => {
    if (value === null || value === undefined) {
      return undefined;
    }

    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  });

const createMaibDirectPaymentInputSchema = z.object({
  clientIp: ipv4Schema,
  amount: z.coerce.number().finite().positive(),
  currency: currencySchema,
  language: z.enum(["ro", "en", "ru"]),
  description: nullableTrimmedString(z.string().trim().max(124)),
  clientName: nullableTrimmedString(z.string().trim().max(128)),
  email: nullableTrimmedString(z.string().trim().email().max(40)),
  phone: nullableTrimmedString(z.string().trim().max(40)),
  orderId: uuidSchema,
  delivery: z.coerce.number().finite().nonnegative().optional(),
  items: z.array(maibPayItemInputSchema).max(50).optional(),
  callbackUrl: z.string().trim().url(),
  okUrl: z.string().trim().url(),
  failUrl: z.string().trim().url(),
});

export const validateCreateMaibDirectPaymentInput = (
  input: CreateMaibDirectPaymentInput,
) => createMaibDirectPaymentInputSchema.parse(input);

export const createMaibDirectPayment = async (
  input: CreateMaibDirectPaymentInput,
) => {
  const body = validateCreateMaibDirectPaymentInput(input);
  const payload = await maibRequest({
    path: "/pay",
    method: "POST",
    body,
    schema: maibPayInitResponseSchema,
  });

  if (!payload.result) {
    throw new MaibApiError({
      message: "MAIB nu a returnat datele de inițiere a plății.",
      httpStatus: 502,
      details: payload,
      recoverable: true,
      safeToReleaseReservation: false,
    });
  }

  return payload.result;
};

export const getMaibPaymentInfo = async (payId: string) => {
  const payload = await maibRequest({
    path: `/pay-info/${payId}`,
    method: "GET",
    schema: maibPayInfoResponseSchema,
  });

  if (!payload.result) {
    throw new MaibApiError({
      message: "MAIB nu a returnat detaliile plății.",
      httpStatus: 502,
      details: payload,
      recoverable: true,
    });
  }

  return payload.result;
};

export const createMaibRefund = async (input: CreateMaibRefundInput) => {
  const payload = await maibRequest({
    path: "/refund",
    method: "POST",
    body: input.refundAmount ? input : { payId: input.payId },
    schema: maibRefundResponseSchema,
  });

  if (!payload.result) {
    throw new MaibApiError({
      message: "MAIB nu a returnat datele de refund.",
      httpStatus: 502,
      details: payload,
      recoverable: true,
    });
  }

  return payload.result;
};

const sortByKeyRecursive = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(sortByKeyRecursive);
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b),
    );
    return Object.fromEntries(entries.map(([key, child]) => [key, sortByKeyRecursive(child)]));
  }

  return value;
};

const flattenValuesRecursively = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.flatMap(flattenValuesRecursively);
  }

  if (value && typeof value === "object") {
    return Object.values(value as Record<string, unknown>).flatMap(flattenValuesRecursively);
  }

  return [String(value ?? "")];
};

export const createMaibSignature = (
  result: Record<string, unknown>,
  signatureKey: string,
) => {
  const sorted = sortByKeyRecursive(result);
  const signString = [...flattenValuesRecursively(sorted), signatureKey].join(":");
  return createHash("sha256").update(signString).digest("base64");
};

export const verifyMaibSignature = (
  payload: MaibCallbackPayload,
  signatureKey: string,
) => {
  const computed = createMaibSignature(payload.result, signatureKey);
  const expectedBuffer = Buffer.from(computed);
  const receivedBuffer = Buffer.from(payload.signature);
  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }
  return timingSafeEqual(expectedBuffer, receivedBuffer);
};

export const parseMaibCallbackPayload = (input: unknown) =>
  maibCallbackPayloadSchema.parse(input);

export const mapMaibStatusToInternalStatus = (
  status?: string | null,
): InternalPaymentStatus => {
  switch (status) {
    case "OK":
      return "reusita";
    case "FAILED":
    case "DECLINED":
      return "esuat";
    case "TIMEOUT":
      return "expirata";
    case "PENDING":
      return "procesare";
    case "CREATED":
      return "in_asteptare";
    default:
      return "suspecta";
  }
};

export const isMaibTerminalStatus = (status?: string | null) =>
  status === "OK" ||
  status === "FAILED" ||
  status === "DECLINED" ||
  status === "TIMEOUT";

export const buildMaibEventKey = (payloadRaw: string) =>
  createHmac("sha256", "maib-callback").update(payloadRaw).digest("hex");

export const buildPaymentIdempotencyKey = () => randomUUID();

export const extractBestEffortIpv4 = (values: Array<string | null | undefined>) => {
  for (const value of values) {
    const parts = value
      ?.split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);

    for (const candidate of parts ?? []) {
      const normalized = candidate.replace(/^::ffff:/, "");
      if (/^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/.test(normalized)) {
        return normalized;
      }
    }
  }

  return null;
};

export const MAIB_DOCUMENTED_CALLBACK_IPS = [
  "91.250.245.70",
  "91.250.245.71",
  "91.250.245.142",
] as const;
