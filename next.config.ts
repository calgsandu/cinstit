import { createHash } from "node:crypto";
import { dirname } from "path";
import { fileURLToPath } from "url";
import type { NextConfig } from "next";
import { getApprovedImageRemotePatterns } from "./src/lib/security/media-sources";
import { getOrganizationJsonLd } from "./src/lib/site/organization-json-ld";

const rootDir = dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === "production";
const organizationJsonLdHash = createHash("sha256")
  .update(getOrganizationJsonLd())
  .digest("base64");

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self'",
  `script-src 'self' 'sha256-${organizationJsonLdHash}'${isProduction ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  `connect-src 'self' https:${isProduction ? "" : " http: ws: wss:"}`,
  "font-src 'self' data: https:",
  "frame-src 'self' https://maib.ecommerce.md https://*.maibmerchants.md",
  ...(isProduction ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  ...(isProduction
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=31536000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: rootDir,
  images: {
    remotePatterns: getApprovedImageRemotePatterns(),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
