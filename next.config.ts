import { dirname } from "path";
import { fileURLToPath } from "url";
import type { NextConfig } from "next";
import { getApprovedImageRemotePatterns } from "./src/lib/security/media-sources";
import removedVariantRedirects from "./src/lib/site/removed-variant-redirects.json";

const removedCategoryRedirects: Record<string, string> = {
  "hobby-si-recreatie": "agrement-si-sport",
  "recreere-activa-si-turism": "agrement-si-sport",
  sport: "agrement-si-sport",
  telefoane: "smartphone-uri-si-gadget-uri",
  "produse-pentru-copii": "lumea-copiilor",
  "produse-pentru-animale-de-companie": "animale-de-companie",
  "frumusete-si-sanatate": "ingrijire-personala",
  "computer-2": "computer",
  "computer-3": "computer",
  // comasare 2026-12-01
  "audio-foto-video": "tv-audio-video-hi-fi",
  "reportofoane-digitale": "tv-audio-video-hi-fi/reportofoane",
  "birotica-si-retelistica/toner-2": "birotica-si-retelistica/cartuse-toner",
  "agrement-si-sport/stair-trainer": "agrement-si-sport/stepper",
  "animale-de-companie/hranitoare-pentru-animale": "animale-de-companie/accesorii-pentru-animale",
  "tv-audio-video-hi-fi/accesorii-curatare-si-protectie": "tv-audio-video-hi-fi/iluminare-si-accesorii-foto",
};

const rootDir =dirname(fileURLToPath(import.meta.url));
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
  // Coolify builds on a 4 GB server. Limiting build workers prevents Next.js
  // from exhausting RAM and rebooting the host during production deploys.
  experimental: {
    cpus: 1,
  },
  // Allow browsers on the local network to load Next.js dev assets/endpoints.
  // Without these, a phone can render SSR HTML via the Mac's LAN IP, but
  // client components do not hydrate and buttons appear unresponsive.
  allowedDevOrigins: [
    "127.0.0.1",
    "10.*.*.*",
    "172.20.*.*",
    "192.168.*.*",
    "*.local",
  ],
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
      // Categorii sterse la comasarea din 2026-06-27 care mai au impresii in
      // GSC; restul (fashion, business, certificate) raman 404.
      ...Object.entries(removedCategoryRedirects).map(([from, to]) => ({
        source: `/categorie/${from}`,
        destination: `/categorie/${to}`,
        permanent: true,
      })),
      // Dublurile de varianta sterse pe 2026-09-23 (acelasi nume, alt cod de
      // furnizor) trimit la varianta pastrata, inainte de randare: pagina
      // porneste streaming-ul si un redirect de acolo iese 200 + meta refresh.
      ...Object.entries(removedVariantRedirects).map(([from, to]) => ({
        source: `/product/${from}`,
        destination: `/product/${to}`,
        permanent: true,
      })),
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
