"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAIB_DOCUMENTED_CALLBACK_IPS = exports.extractBestEffortIpv4 = exports.buildPaymentIdempotencyKey = exports.buildMaibEventKey = exports.isMaibTerminalStatus = exports.mapMaibStatusToInternalStatus = exports.parseMaibCallbackPayload = exports.verifyMaibSignature = exports.createMaibSignature = exports.createMaibRefund = exports.getMaibPaymentInfo = exports.createMaibDirectPayment = exports.validateCreateMaibDirectPaymentInput = exports.assertAllowedMaibPayUrl = exports.isAllowedMaibPayUrl = exports.shouldReleaseReservationForMaibFailure = exports.isAllowedMaibCallbackIp = exports.getAllowedMaibCallbackIps = exports.getMaibCallbackIpPolicy = exports.isRetryableMaibEventProcessingNote = exports.isSuccessfulMaibRefundStatus = exports.assessMaibRefundEligibility = exports.getMaibCallbackAcknowledgement = exports.shouldIgnoreMaibStatusRegression = exports.assessMaibPaymentMatch = exports.serializeMaibPayloadForStorage = exports.hashMaibSignatureForStorage = exports.getMaibPayloadRetentionDays = exports.getAllowedMaibPayUrlHosts = exports.getMaibSignatureKey = exports.MaibApiError = void 0;
const node_crypto_1 = require("node:crypto");
const zod_1 = require("zod");
const MAIB_API_BASE_URL = process.env.MAIB_API_BASE_URL?.trim() || "https://api.maibmerchants.md/v1";
const MAIB_DEFAULT_PAY_URL_HOSTS = ["maib.ecommerce.md"];
const MAIB_SUPPORTED_CURRENCIES = ["MDL", "EUR", "USD"];
const MAIB_GATEWAY_STATUSES = [
    "OK",
    "FAILED",
    "CREATED",
    "PENDING",
    "DECLINED",
    "TIMEOUT",
];
const MAIB_REFUND_STATUSES = ["OK", "REVERSED"];
const MAIB_THREE_DS_STATUSES = [
    "AUTHENTICATED",
    "NOT_AUTHENTICATED",
    "UNAVAILABLE",
    "ATTEMPTED",
    "REJECTED",
    "SKIPPED",
    "NOTPARTICIPATED",
];
const MAIB_STORED_PAYLOAD_MAX_BYTES = 8 * 1024;
const MAIB_DEFAULT_PAYLOAD_RETENTION_DAYS = 30;
const CALLBACK_IP_POLICIES = ["enforce", "signature_only"];
const uuidSchema = zod_1.z.string().uuid();
const ipv4Schema = zod_1.z
    .string()
    .regex(/^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/, "Expected an IPv4 address");
const currencySchema = zod_1.z.enum(MAIB_SUPPORTED_CURRENCIES);
const gatewayStatusSchema = zod_1.z.enum(MAIB_GATEWAY_STATUSES);
const refundStatusSchema = zod_1.z.enum(MAIB_REFUND_STATUSES);
const threeDsStatusSchema = zod_1.z.enum(MAIB_THREE_DS_STATUSES);
const billerExpirySchema = zod_1.z.string().regex(/^(0[1-9]|1[0-2])\d{2}$/);
const maskedCardNumberSchema = zod_1.z
    .string()
    .trim()
    .min(12)
    .max(32)
    .regex(/^[0-9*]+$/);
const boundedText = (max) => zod_1.z.string().trim().min(1).max(max);
const parsePositiveInteger = (value, fallback) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};
const maibErrorSchema = zod_1.z.object({
    errorCode: zod_1.z.string(),
    errorMessage: zod_1.z.string(),
    errorArgs: zod_1.z.record(zod_1.z.string(), zod_1.z.unknown()).optional(),
});
const maibBaseResponseSchema = zod_1.z.object({
    ok: zod_1.z.boolean(),
    errors: zod_1.z.array(maibErrorSchema).optional(),
});
const maibTokenResponseSchema = maibBaseResponseSchema.extend({
    result: zod_1.z
        .object({
        accessToken: zod_1.z.string(),
        expiresIn: zod_1.z.number().int().positive(),
        refreshToken: zod_1.z.string(),
        refreshExpiresIn: zod_1.z.number().int().positive(),
        tokenType: zod_1.z.string(),
    })
        .optional(),
});
const maibPayInitResponseSchema = maibBaseResponseSchema.extend({
    result: zod_1.z
        .object({
        payId: uuidSchema,
        orderId: uuidSchema.nullable().optional(),
        payUrl: zod_1.z.string().url(),
    })
        .optional(),
});
const maibPayInfoResponseSchema = maibBaseResponseSchema.extend({
    result: zod_1.z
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
        amount: zod_1.z.coerce.number().finite().nonnegative(),
        confirmAmount: zod_1.z.coerce.number().nullable().optional(),
        refundAmount: zod_1.z.coerce.number().nullable().optional(),
        currency: currencySchema,
        description: zod_1.z.string().trim().max(124).nullable().optional(),
        clientIp: ipv4Schema.nullable().optional(),
        clientName: zod_1.z.string().trim().max(128).nullable().optional(),
        email: zod_1.z.string().trim().email().max(40).nullable().optional(),
        phone: zod_1.z.string().trim().max(40).nullable().optional(),
        delivery: zod_1.z.coerce.number().nullable().optional(),
        items: zod_1.z
            .array(zod_1.z.object({
            id: zod_1.z.string().trim().max(36).nullable().optional(),
            name: zod_1.z.string().trim().max(128).nullable().optional(),
            price: zod_1.z.coerce.number().nullable().optional(),
            quantity: zod_1.z.coerce.number().int().nullable().optional(),
            total: zod_1.z.coerce.number().nullable().optional(),
        }))
            .optional(),
    })
        .optional(),
});
const maibRefundResponseSchema = maibBaseResponseSchema.extend({
    result: zod_1.z
        .object({
        payId: uuidSchema,
        orderId: uuidSchema.nullable().optional(),
        status: refundStatusSchema,
        statusCode: boundedText(16).nullable().optional(),
        statusMessage: boundedText(255).nullable().optional(),
        refundAmount: zod_1.z.coerce.number().finite().positive(),
    })
        .optional(),
});
const maibCallbackPayloadSchema = zod_1.z.object({
    result: zod_1.z.object({
        payId: uuidSchema,
        orderId: uuidSchema.optional(),
        status: gatewayStatusSchema,
        statusCode: boundedText(16).optional(),
        statusMessage: boundedText(255).optional(),
        threeDs: threeDsStatusSchema.optional(),
        rrn: boundedText(32).optional(),
        approval: boundedText(32).optional(),
        cardNumber: maskedCardNumberSchema.optional(),
        amount: zod_1.z.coerce.number().finite().positive(),
        currency: currencySchema,
        billerId: uuidSchema.optional(),
        billerExpiry: billerExpirySchema.optional(),
    }),
    signature: zod_1.z.string().trim().min(20).max(255),
});
class MaibApiError extends Error {
    httpStatus;
    maibErrorCode;
    details;
    recoverable;
    safeToReleaseReservation;
    constructor(options) {
        super(options.message);
        this.name = "MaibApiError";
        this.httpStatus = options.httpStatus;
        this.maibErrorCode = options.maibErrorCode;
        this.details = options.details;
        this.recoverable = options.recoverable ?? false;
        this.safeToReleaseReservation = options.safeToReleaseReservation ?? false;
    }
}
exports.MaibApiError = MaibApiError;
let tokenState = null;
let tokenPromise = null;
const toBaseUrl = (baseUrl) => {
    const value = baseUrl?.trim() || MAIB_API_BASE_URL;
    return value.endsWith("/") ? value.slice(0, -1) : value;
};
const getMaibProjectCredentials = () => {
    const projectId = process.env.MAIB_PROJECT_ID?.trim();
    const projectSecret = process.env.MAIB_PROJECT_SECRET?.trim();
    if (!projectId || !projectSecret) {
        throw new Error("Configurația MAIB lipsește. Setează MAIB_PROJECT_ID și MAIB_PROJECT_SECRET.");
    }
    return { projectId, projectSecret };
};
const getMaibSignatureKey = () => {
    const signatureKey = process.env.MAIB_SIGNATURE_KEY?.trim();
    if (!signatureKey) {
        throw new Error("Configurația MAIB lipsește. Setează MAIB_SIGNATURE_KEY.");
    }
    return signatureKey;
};
exports.getMaibSignatureKey = getMaibSignatureKey;
const getAllowedMaibPayUrlHosts = () => {
    const configuredHosts = process.env.MAIB_PAY_URL_ALLOWED_HOSTS?.trim();
    if (!configuredHosts) {
        return [...MAIB_DEFAULT_PAY_URL_HOSTS];
    }
    return configuredHosts
        .split(",")
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean);
};
exports.getAllowedMaibPayUrlHosts = getAllowedMaibPayUrlHosts;
const getMaibPayloadRetentionDays = () => parsePositiveInteger(process.env.MAIB_RAW_PAYLOAD_RETENTION_DAYS, MAIB_DEFAULT_PAYLOAD_RETENTION_DAYS);
exports.getMaibPayloadRetentionDays = getMaibPayloadRetentionDays;
const maskEmailForStorage = (value) => {
    const [localPart, domain] = value.split("@");
    if (!localPart || !domain) {
        return "[redacted-email]";
    }
    const visibleLocal = localPart.slice(0, 2);
    return `${visibleLocal}${"*".repeat(Math.max(localPart.length - visibleLocal.length, 1))}@${domain}`;
};
const maskPhoneForStorage = (value) => {
    const trimmed = value.trim();
    if (trimmed.length <= 4) {
        return "[redacted-phone]";
    }
    return `${trimmed.slice(0, 3)}${"*".repeat(Math.max(trimmed.length - 5, 1))}${trimmed.slice(-2)}`;
};
const truncateStringForStorage = (value, maxLength = 512) => value.length > maxLength ? `${value.slice(0, maxLength)}...[truncated]` : value;
const sanitizeMaibPayloadValue = (value, parentKey) => {
    if (Array.isArray(value)) {
        return value.map((entry) => sanitizeMaibPayloadValue(entry));
    }
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.entries(value).map(([key, child]) => [
            key,
            sanitizeMaibPayloadValue(child, key),
        ]));
    }
    if (typeof value !== "string") {
        return value;
    }
    const normalizedKey = parentKey?.toLowerCase() ?? "";
    if (normalizedKey === "signature" ||
        normalizedKey === "callbacksignature" ||
        normalizedKey === "accesstoken" ||
        normalizedKey === "refreshtoken" ||
        normalizedKey === "projectsecret" ||
        normalizedKey === "authorization") {
        return `[redacted:${(0, node_crypto_1.createHash)("sha256").update(value).digest("hex")}]`;
    }
    if (normalizedKey === "email") {
        return maskEmailForStorage(value);
    }
    if (normalizedKey === "phone") {
        return maskPhoneForStorage(value);
    }
    return truncateStringForStorage(value);
};
const hashMaibSignatureForStorage = (signature) => (0, node_crypto_1.createHash)("sha256").update(signature).digest("hex");
exports.hashMaibSignatureForStorage = hashMaibSignatureForStorage;
const serializeMaibPayloadForStorage = (input) => {
    const raw = typeof input === "string"
        ? input
        : JSON.stringify(input, (_key, value) => typeof value === "bigint" ? value.toString() : value);
    const parsed = typeof input === "string"
        ? (() => {
            try {
                return JSON.parse(input);
            }
            catch {
                return input;
            }
        })()
        : input;
    const sanitized = {
        payloadHash: (0, node_crypto_1.createHash)("sha256").update(raw).digest("hex"),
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
exports.serializeMaibPayloadForStorage = serializeMaibPayloadForStorage;
const assessMaibPaymentMatch = (args) => {
    const currencyMatches = args.expectedCurrency === args.receivedCurrency;
    const orderMatches = !args.expectedOrderId || args.expectedOrderId === args.receivedOrderId;
    const amountMatches = Math.abs(args.expectedAmount - args.receivedAmount) < 0.001;
    return {
        amountMatches,
        currencyMatches,
        orderMatches,
        shouldFlagMismatch: !currencyMatches || !orderMatches || !amountMatches,
    };
};
exports.assessMaibPaymentMatch = assessMaibPaymentMatch;
const shouldIgnoreMaibStatusRegression = (args) => args.currentStatus === "reusita" && args.nextStatus !== "reusita";
exports.shouldIgnoreMaibStatusRegression = shouldIgnoreMaibStatusRegression;
const getMaibCallbackAcknowledgement = (args) => {
    if (args.note === "duplicate_event" ||
        args.note === "ignored_regression" ||
        args.note === "mismatch" ||
        args.note === "provider_pay_id_conflict" ||
        args.note === "terminal_conflict") {
        return { ok: true, status: 200, message: null };
    }
    if (args.note === "payment_not_found") {
        return {
            ok: false,
            status: 503,
            message: "Plata nu a putut fi reconciliata local.",
        };
    }
    if (args.status === "suspecta") {
        return {
            ok: false,
            status: 409,
            message: "Callback-ul MAIB intra in conflict cu starea locala a platii.",
        };
    }
    return { ok: true, status: 200, message: null };
};
exports.getMaibCallbackAcknowledgement = getMaibCallbackAcknowledgement;
const assessMaibRefundEligibility = (args) => {
    if (!args.providerPayId) {
        return {
            eligible: false,
            reason: "missing_provider_pay_id",
            refundAmount: null,
        };
    }
    if (args.paymentStatus === "rambursata") {
        return {
            eligible: false,
            reason: "already_refunded",
            refundAmount: null,
        };
    }
    if (args.paymentStatus !== "reusita") {
        return {
            eligible: false,
            reason: "payment_not_captured",
            refundAmount: null,
        };
    }
    const normalizedPaymentAmount = Number(args.paymentAmount);
    if (!Number.isFinite(normalizedPaymentAmount) || normalizedPaymentAmount <= 0) {
        return {
            eligible: false,
            reason: "invalid_payment_amount",
            refundAmount: null,
        };
    }
    const normalizedRefundAmount = args.requestedAmount === undefined || args.requestedAmount === null
        ? normalizedPaymentAmount
        : Number(args.requestedAmount);
    if (!Number.isFinite(normalizedRefundAmount) || normalizedRefundAmount <= 0) {
        return {
            eligible: false,
            reason: "invalid_refund_amount",
            refundAmount: null,
        };
    }
    const roundedRefundAmount = Math.round(normalizedRefundAmount * 100) / 100;
    if (roundedRefundAmount - normalizedPaymentAmount > 0.001) {
        return {
            eligible: false,
            reason: "refund_amount_exceeds_payment",
            refundAmount: null,
        };
    }
    return {
        eligible: true,
        reason: null,
        refundAmount: roundedRefundAmount,
    };
};
exports.assessMaibRefundEligibility = assessMaibRefundEligibility;
const isSuccessfulMaibRefundStatus = (status) => status === "OK";
exports.isSuccessfulMaibRefundStatus = isSuccessfulMaibRefundStatus;
const isRetryableMaibEventProcessingNote = (note) => note === "payment_not_found";
exports.isRetryableMaibEventProcessingNote = isRetryableMaibEventProcessingNote;
const getMaibCallbackIpPolicy = () => {
    const explicit = process.env.MAIB_CALLBACK_IP_POLICY?.trim().toLowerCase();
    if (explicit && CALLBACK_IP_POLICIES.includes(explicit)) {
        return explicit;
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
exports.getMaibCallbackIpPolicy = getMaibCallbackIpPolicy;
const getAllowedMaibCallbackIps = () => {
    const allowedIpsRaw = process.env.MAIB_CALLBACK_IP_ALLOWLIST?.trim();
    return allowedIpsRaw
        ? allowedIpsRaw.split(",").map((entry) => entry.trim()).filter(Boolean)
        : [...exports.MAIB_DOCUMENTED_CALLBACK_IPS];
};
exports.getAllowedMaibCallbackIps = getAllowedMaibCallbackIps;
const isAllowedMaibCallbackIp = (args) => {
    if (args.policy === "signature_only") {
        return true;
    }
    if (!args.sourceIp) {
        return false;
    }
    const allowedIps = args.allowedIps ?? exports.MAIB_DOCUMENTED_CALLBACK_IPS;
    return allowedIps.includes(args.sourceIp);
};
exports.isAllowedMaibCallbackIp = isAllowedMaibCallbackIp;
const formatMaibErrorMessage = (payload, fallback) => {
    const firstError = payload?.errors?.[0];
    if (!firstError)
        return fallback;
    return `${firstError.errorCode}: ${firstError.errorMessage}`;
};
const shouldReleaseReservationForMaibFailure = (args) => {
    if (args.httpStatus >= 400 && args.httpStatus < 500) {
        return true;
    }
    const normalizedPath = args.path.startsWith("/") ? args.path : `/${args.path}`;
    return normalizedPath === "/pay" && args.payload?.ok === false;
};
exports.shouldReleaseReservationForMaibFailure = shouldReleaseReservationForMaibFailure;
const isAllowedMaibPayUrl = (args) => {
    let parsed;
    try {
        parsed = new URL(args.payUrl);
    }
    catch {
        return false;
    }
    if (parsed.protocol !== "https:") {
        return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    const allowedHosts = args.allowedHosts ?? (0, exports.getAllowedMaibPayUrlHosts)();
    return allowedHosts.some((allowedHost) => {
        const normalizedAllowedHost = allowedHost.toLowerCase();
        return (hostname === normalizedAllowedHost ||
            hostname.endsWith(`.${normalizedAllowedHost}`));
    });
};
exports.isAllowedMaibPayUrl = isAllowedMaibPayUrl;
const assertAllowedMaibPayUrl = (payUrl) => {
    if ((0, exports.isAllowedMaibPayUrl)({
        payUrl,
    })) {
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
exports.assertAllowedMaibPayUrl = assertAllowedMaibPayUrl;
const parseResponseJson = async (response) => {
    const text = await response.text();
    if (!text.trim()) {
        return null;
    }
    try {
        return JSON.parse(text);
    }
    catch {
        throw new MaibApiError({
            message: "Răspuns invalid primit de la MAIB.",
            httpStatus: response.status,
            recoverable: response.status >= 500,
        });
    }
};
const mapTokenState = (payload) => {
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
const requestTokenWithCredentials = async () => {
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
const requestTokenWithRefresh = async (refreshToken) => {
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
const loadAccessToken = async () => {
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
        }
        finally {
            tokenPromise = null;
        }
    })();
    return tokenPromise;
};
const maibRequest = async ({ path, method, schema, body, headers, retryOnUnauthorized = true, }) => {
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
        const fallbackMessage = method === "GET"
            ? "MAIB nu a putut returna informația de plată."
            : "MAIB nu a putut procesa cererea de plată.";
        throw new MaibApiError({
            message: formatMaibErrorMessage(maibBasePayload, fallbackMessage),
            httpStatus: response.status,
            maibErrorCode: maibBasePayload?.errors?.[0]?.errorCode,
            details: payload,
            safeToReleaseReservation: (0, exports.shouldReleaseReservationForMaibFailure)({
                path,
                httpStatus: response.status,
                payload: maibBasePayload,
            }),
            recoverable: response.status >= 500 || response.status === 429 || response.status === 503,
        });
    }
    return payload;
};
const maibPayItemInputSchema = zod_1.z.object({
    id: zod_1.z.string().trim().min(1).max(36),
    name: zod_1.z.string().trim().min(1).max(128),
    price: zod_1.z.coerce.number().finite().nonnegative(),
    quantity: zod_1.z.coerce.number().int().positive(),
});
const nullableTrimmedString = (schema) => schema.nullable().optional().transform((value) => {
    if (value === null || value === undefined) {
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
});
const createMaibDirectPaymentInputSchema = zod_1.z.object({
    clientIp: ipv4Schema,
    amount: zod_1.z.coerce.number().finite().positive(),
    currency: currencySchema,
    language: zod_1.z.enum(["ro", "en", "ru"]),
    description: nullableTrimmedString(zod_1.z.string().trim().max(124)),
    clientName: nullableTrimmedString(zod_1.z.string().trim().max(128)),
    email: nullableTrimmedString(zod_1.z.string().trim().email().max(40)),
    phone: nullableTrimmedString(zod_1.z.string().trim().max(40)),
    orderId: uuidSchema,
    delivery: zod_1.z.coerce.number().finite().nonnegative().optional(),
    items: zod_1.z.array(maibPayItemInputSchema).max(50).optional(),
    callbackUrl: zod_1.z.string().trim().url(),
    okUrl: zod_1.z.string().trim().url(),
    failUrl: zod_1.z.string().trim().url(),
});
const validateCreateMaibDirectPaymentInput = (input) => createMaibDirectPaymentInputSchema.parse(input);
exports.validateCreateMaibDirectPaymentInput = validateCreateMaibDirectPaymentInput;
const createMaibDirectPayment = async (input) => {
    const body = (0, exports.validateCreateMaibDirectPaymentInput)(input);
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
exports.createMaibDirectPayment = createMaibDirectPayment;
const getMaibPaymentInfo = async (payId) => {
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
exports.getMaibPaymentInfo = getMaibPaymentInfo;
const createMaibRefund = async (input) => {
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
exports.createMaibRefund = createMaibRefund;
const sortByKeyRecursive = (value) => {
    if (Array.isArray(value)) {
        return value.map(sortByKeyRecursive);
    }
    if (value && typeof value === "object") {
        const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b));
        return Object.fromEntries(entries.map(([key, child]) => [key, sortByKeyRecursive(child)]));
    }
    return value;
};
const flattenValuesRecursively = (value) => {
    if (Array.isArray(value)) {
        return value.flatMap(flattenValuesRecursively);
    }
    if (value && typeof value === "object") {
        return Object.values(value).flatMap(flattenValuesRecursively);
    }
    return [String(value ?? "")];
};
const createMaibSignature = (result, signatureKey) => {
    const sorted = sortByKeyRecursive(result);
    const signString = [...flattenValuesRecursively(sorted), signatureKey].join(":");
    return (0, node_crypto_1.createHash)("sha256").update(signString).digest("base64");
};
exports.createMaibSignature = createMaibSignature;
const verifyMaibSignature = (payload, signatureKey) => {
    const computed = (0, exports.createMaibSignature)(payload.result, signatureKey);
    const expectedBuffer = Buffer.from(computed);
    const receivedBuffer = Buffer.from(payload.signature);
    if (expectedBuffer.length !== receivedBuffer.length) {
        return false;
    }
    return (0, node_crypto_1.timingSafeEqual)(expectedBuffer, receivedBuffer);
};
exports.verifyMaibSignature = verifyMaibSignature;
const parseMaibCallbackPayload = (input) => maibCallbackPayloadSchema.parse(input);
exports.parseMaibCallbackPayload = parseMaibCallbackPayload;
const mapMaibStatusToInternalStatus = (status) => {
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
exports.mapMaibStatusToInternalStatus = mapMaibStatusToInternalStatus;
const isMaibTerminalStatus = (status) => status === "OK" ||
    status === "FAILED" ||
    status === "DECLINED" ||
    status === "TIMEOUT";
exports.isMaibTerminalStatus = isMaibTerminalStatus;
const buildMaibEventKey = (payloadRaw) => (0, node_crypto_1.createHmac)("sha256", "maib-callback").update(payloadRaw).digest("hex");
exports.buildMaibEventKey = buildMaibEventKey;
const buildPaymentIdempotencyKey = () => (0, node_crypto_1.randomUUID)();
exports.buildPaymentIdempotencyKey = buildPaymentIdempotencyKey;
const extractBestEffortIpv4 = (values) => {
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
exports.extractBestEffortIpv4 = extractBestEffortIpv4;
exports.MAIB_DOCUMENTED_CALLBACK_IPS = [
    "91.250.245.70",
    "91.250.245.71",
    "91.250.245.142",
];
