import { Pool } from "pg";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { sendPasswordResetEmail } from "@/lib/notifications/password-reset";

/**
 * Better Auth gazduit de noi.
 *
 * Neon Auth era acelasi Better Auth, rulat de Neon (API-ul Neon raporteaza
 * `auth_provider: "better_auth"`), peste tabelele din schema `neon_auth`.
 * Migrarea schimba doar cine ruleaza serverul de auth, nu si modelul de date:
 * tabelele raman pe loc, iar poolul de mai jos isi pune `neon_auth` pe
 * search_path ca Better Auth sa le gaseasca fara sa le mutam.
 */

const databaseUrl = process.env.DATABASE_URL;
const secret =
  process.env.BETTER_AUTH_SECRET?.trim() ||
  process.env.AUTH_SESSION_SECRET?.trim() ||
  process.env.NEON_AUTH_COOKIE_SECRET?.trim();
const baseURL =
  process.env.APP_URL?.trim() || process.env.NEXT_PUBLIC_APP_URL?.trim();

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined");
}

if (!secret || secret.length < 32) {
  throw new Error(
    "BETTER_AUTH_SECRET (or AUTH_SESSION_SECRET) must be at least 32 characters long",
  );
}

if (!baseURL) {
  throw new Error("APP_URL or NEXT_PUBLIC_APP_URL is not defined");
}

const authPool = new Pool({
  connectionString: databaseUrl,
  // Tabelele de auth stau in schema `neon_auth`; Better Auth le interogheaza
  // necalificat (`user`, `session`, ...), deci search_path-ul face legatura.
  options: "-c search_path=neon_auth,public",
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

// Fara listener, un client idle care pierde conexiunea omoara procesul Node.
authPool.on("error", (error) => {
  console.error("[auth] idle client error:", error.message);
});

const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim();
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

if (!googleClientId || !googleClientSecret) {
  console.warn(
    "[auth] GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET lipsesc — autentificarea cu Google este dezactivata.",
  );
}

export const auth = betterAuth({
  database: authPool,
  secret,
  baseURL,
  trustedOrigins: [baseURL],
  emailAndPassword: {
    enabled: true,
    // Aceeasi durata ca la Neon Auth, ca mesajele din UI sa ramana adevarate.
    resetPasswordTokenExpiresIn: 15 * 60,
    sendResetPassword: async ({ user, url }) => {
      if (!user.email) return;
      await sendPasswordResetEmail({
        to: user.email,
        resetUrl: url,
        name: user.name,
      });
    },
  },
  advanced: {
    database: {
      // Tabelele din `neon_auth` au fost create de Neon cu chei `uuid`
      // (`id uuid default gen_random_uuid()`, iar `userId` tot uuid). Better
      // Auth genereaza implicit id-uri base62 de 32 de caractere, pe care
      // Postgres le respinge cu `invalid input syntax for type uuid`.
      generateId: "uuid",
    },
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        },
      }
    : {}),
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          // Fuzioneaza cosul de invitat si revalideaza paginile dependente de
          // utilizator. Rula in callback-ul OAuth cat timp auth-ul era remote;
          // aici prinde si login-ul cu parola, nu doar Google.
          try {
            const { finalizeAuthenticatedSession } = await import(
              "@/features/storefront/server"
            );
            await finalizeAuthenticatedSession(session.userId);
          } catch (error) {
            // Autentificarea nu trebuie sa pice din cauza fuziunii cosului.
            console.error("[auth] finalizeAuthenticatedSession a esuat:", error);
          }
        },
      },
    },
  },
  // nextCookies() trebuie sa fie ultimul plugin: el scrie cookie-urile setate
  // de apelurile `auth.api.*` facute din server actions.
  plugins: [admin(), nextCookies()],
});
