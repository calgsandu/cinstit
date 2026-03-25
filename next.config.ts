import { dirname } from "path";
import { fileURLToPath } from "url";
import type { NextConfig } from "next";
import { getApprovedImageRemotePatterns } from "./src/lib/security/media-sources";

const rootDir = dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === "production";

// CSP is set per-request in middleware.ts (nonce-based) so it is intentionally
// omitted here. The remaining headers are static and safe to set globally.
const securityHeaders = [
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
  {
    // Prevents cross-origin windows from retaining access to this window after
    // navigation. "same-origin-allow-popups" allows payment redirect popups.
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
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
  output: "standalone",
  outputFileTracingRoot: rootDir,
  // Allow accessing the dev server via 127.0.0.1 (Next.js 15+ blocks cross-site
  // dev requests by default; 127.0.0.1 is not in the built-in allowlist).
  allowedDevOrigins: ["127.0.0.1"],
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [70, 75],
    remotePatterns: getApprovedImageRemotePatterns(),
  },
  async redirects() {
    return [
      {
        source: "/category/:slug*",
        destination: "/categorie/:slug*",
        permanent: true,
      },
    ];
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
