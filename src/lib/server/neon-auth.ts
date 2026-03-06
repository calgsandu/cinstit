import { createNeonAuth } from "@neondatabase/neon-js/auth/next/server";

const baseUrl =
  process.env.NEON_AUTH_BASE_URL?.trim() || process.env.NEON_AUTH_URL?.trim();

const cookieSecret =
  process.env.NEON_AUTH_COOKIE_SECRET?.trim() ||
  process.env.AUTH_SESSION_SECRET?.trim();

if (!baseUrl) {
  throw new Error("NEON_AUTH_BASE_URL or NEON_AUTH_URL is not defined");
}

if (!cookieSecret) {
  throw new Error("NEON_AUTH_COOKIE_SECRET or AUTH_SESSION_SECRET is not defined");
}

export const auth = createNeonAuth({
  baseUrl,
  cookies: {
    secret: cookieSecret,
    sessionDataTtl: 300,
  },
});
