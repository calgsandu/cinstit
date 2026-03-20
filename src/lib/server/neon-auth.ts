import { createNeonAuth } from "@neondatabase/neon-js/auth/next/server";

const baseUrl =
  process.env.NEON_AUTH_BASE_URL?.trim() || process.env.NEON_AUTH_URL?.trim();

const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();

if (!baseUrl) {
  throw new Error("NEON_AUTH_BASE_URL or NEON_AUTH_URL is not defined");
}

if (!cookieSecret) {
  throw new Error("NEON_AUTH_COOKIE_SECRET is not defined");
}

if (cookieSecret.length < 32) {
  throw new Error("NEON_AUTH_COOKIE_SECRET must be at least 32 characters long");
}

export const auth = createNeonAuth({
  baseUrl,
  cookies: {
    secret: cookieSecret,
    sessionDataTtl: 300,
  },
});
