import { createHash } from "node:crypto";
import { dirname } from "path";
import { fileURLToPath } from "url";
import type { NextConfig } from "next";
import {
  getApprovedImageOrigins,
  getApprovedImageRemotePatterns,
} from "./src/lib/security/media-sources";
import { getOrganizationJsonLd } from "./src/lib/site/organization-json-ld";

const rootDir = dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === "production";
const organizationJsonLdHash = createHash("sha256")
  .update(getOrganizationJsonLd())
  .digest("base64");
const approvedImageOrigins = getApprovedImageOrigins().map((origin) => origin.origin);
const cloudinaryOrigin = process.env.CLOUDINARY_CLOUD_NAME?.trim()
  ? "https://res.cloudinary.com"
  : null;
const imageSrcList = [
  "'self'",
  "data:",
  "blob:",
  ...approvedImageOrigins,
  ...(cloudinaryOrigin ? [cloudinaryOrigin] : []),
];
const connectSrcList = [
  "'self'",
  ...approvedImageOrigins,
  ...(isProduction ? [] : ["http://localhost:3000", "http://127.0.0.1:3000", "ws://localhost:3000", "ws://127.0.0.1:3000"]),
];
const frameSrcList = [
  "'self'",
  "https://maib.ecommerce.md",
  "https://euplatesc.maibmerchants.md",
  "https://maibmerchants.md",
];

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "form-action 'self'",
  isProduction
    ? `script-src 'self' 'sha256-${organizationJsonLdHash}'`
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  `img-src ${imageSrcList.join(" ")}`,
  `connect-src ${connectSrcList.join(" ")}`,
  "font-src 'self' data:",
  `frame-src ${frameSrcList.join(" ")}`,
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
