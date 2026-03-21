import { createHash } from "node:crypto";

const DEV_FALLBACK_IP_HEADERS = ["x-forwarded-for", "x-real-ip"] as const;

const normalizeHeaderValue = (value: string | null) =>
  value?.split(",")[0]?.trim() || null;

export const normalizeHost = (value: string | null) =>
  value?.split(",")[0]?.trim().toLowerCase() ?? "";

export const hashValue = (value: string) =>
  createHash("sha256").update(value).digest("hex");

export const getTrustedClientIp = (requestHeaders: Headers) => {
  const configuredHeader = process.env.TRUSTED_CLIENT_IP_HEADER?.trim().toLowerCase();

  if (configuredHeader) {
    return normalizeHeaderValue(requestHeaders.get(configuredHeader));
  }

  if (process.env.NODE_ENV !== "production") {
    for (const headerName of DEV_FALLBACK_IP_HEADERS) {
      const candidate = normalizeHeaderValue(requestHeaders.get(headerName));
      if (candidate) {
        return candidate;
      }
    }
  }

  return null;
};

export const getRequestUserAgent = (requestHeaders: Headers) =>
  requestHeaders.get("user-agent")?.trim() || null;

export const getClientKeyHash = (requestHeaders: Headers) => {
  const ip = getTrustedClientIp(requestHeaders);
  if (!ip) {
    return null;
  }

  const userAgent = getRequestUserAgent(requestHeaders) ?? "unknown";
  return hashValue(`${ip}:${userAgent}`);
};

export const getRequestFingerprint = (requestHeaders: Headers) => ({
  ip: getTrustedClientIp(requestHeaders),
  ipHash: (() => {
    const ip = getTrustedClientIp(requestHeaders);
    return ip ? hashValue(ip) : null;
  })(),
  userAgent: getRequestUserAgent(requestHeaders),
});
