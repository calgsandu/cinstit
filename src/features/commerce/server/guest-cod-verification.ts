import {
  createHmac,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  comenzi,
  guestCodVerifications,
  plati,
} from "@/lib/db/schema";
import { sendGuestCodVerificationEmail } from "@/lib/notifications/guest-cod-verification";
import { isDisposableEmailAddress } from "@/lib/security/disposable-email-domains";

type DbTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

const guestCodEmailSchema = z
  .string()
  .trim()
  .email("Adresa de email nu este valida.")
  .max(40, "Adresa de email este prea lunga pentru plata la livrare.");
const verificationCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, "Codul de verificare trebuie sa contina 6 cifre.");

const MAX_VERIFY_ATTEMPTS = 3;
const MAX_SENDS_PER_DAY = 5;
const MAX_GUEST_COD_ORDERS_PER_DAY_PER_IP = 3;
const MAX_GUEST_COD_ORDERS_PER_DAY_PER_EMAIL = 2;
const ACTIVE_GUEST_COD_ORDER_STATUSES = [
  "in_asteptare",
  "platita",
  "in_livrare",
  "in_retur",
] as const;

let cachedSecret: string | null = null;

const toIso = (value: Date | string) =>
  value instanceof Date ? value.toISOString() : new Date(value).toISOString();

const normalizeEmail = (value: string) =>
  guestCodEmailSchema.parse(value).toLowerCase();

const parsePositiveEnvInt = (value: string | undefined, fallback: number) => {
  const parsed = Number(value?.trim());
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.trunc(parsed);
};

const getGuestCodSecret = () => {
  if (cachedSecret) {
    return cachedSecret;
  }

  const explicit =
    process.env.GUEST_COD_VERIFICATION_SECRET?.trim() ||
    process.env.GUEST_CART_TOKEN_SECRET?.trim() ||
    process.env.PAYMENT_RESULT_TOKEN_SECRET?.trim() ||
    process.env.NEON_AUTH_COOKIE_SECRET?.trim();

  if (explicit) {
    cachedSecret = explicit;
    return cachedSecret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Lipseste un secret pentru verificarea guest COD.");
  }

  cachedSecret = process.env.DATABASE_URL?.trim() || "dev-guest-cod-verification-secret";
  return cachedSecret;
};

const signValue = (scope: string, value: string) =>
  createHmac("sha256", getGuestCodSecret()).update(`${scope}:${value}`).digest("hex");

const constantTimeEqual = (left: string, right: string) => {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
};

const encodeTokenPayload = (payload: {
  verificationId: number;
  checkoutOwnerId: string;
  email: string;
  expiresAt: string;
}) => Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");

const decodeTokenPayload = (encoded: string) => {
  const raw = Buffer.from(encoded, "base64url").toString("utf8");
  return JSON.parse(raw) as {
    verificationId: number;
    checkoutOwnerId: string;
    email: string;
    expiresAt: string;
  };
};

const buildVerificationToken = (payload: {
  verificationId: number;
  checkoutOwnerId: string;
  email: string;
  expiresAt: string;
}) => {
  const encodedPayload = encodeTokenPayload(payload);
  const signature = signValue("guest-cod-token", encodedPayload);
  return `${encodedPayload}.${signature}`;
};

const parseVerificationToken = (token: string) => {
  const [encodedPayload, signature] = token.trim().split(".", 2);
  if (!encodedPayload || !signature) {
    throw new Error("Tokenul de verificare COD este invalid.");
  }

  const expectedSignature = signValue("guest-cod-token", encodedPayload);
  if (!constantTimeEqual(expectedSignature, signature)) {
    throw new Error("Tokenul de verificare COD este invalid.");
  }

  const payload = decodeTokenPayload(encodedPayload);
  if (
    !payload ||
    !Number.isInteger(payload.verificationId) ||
    payload.verificationId <= 0 ||
    typeof payload.checkoutOwnerId !== "string" ||
    typeof payload.email !== "string" ||
    typeof payload.expiresAt !== "string"
  ) {
    throw new Error("Tokenul de verificare COD este invalid.");
  }

  return {
    verificationId: payload.verificationId,
    checkoutOwnerId: payload.checkoutOwnerId.trim(),
    email: normalizeEmail(payload.email),
    expiresAt: toIso(payload.expiresAt),
  };
};

const generateVerificationCode = () =>
  randomInt(0, 1_000_000).toString().padStart(6, "0");

const getOtpTtlMinutes = () =>
  parsePositiveEnvInt(process.env.GUEST_COD_OTP_TTL_MINUTES, 10);

const getMaxActiveOrdersPerEmail = () =>
  parsePositiveEnvInt(process.env.GUEST_COD_MAX_ACTIVE_PER_EMAIL, 1);

const getMaxOrdersPerDayPerEmail = () =>
  parsePositiveEnvInt(process.env.GUEST_COD_MAX_PER_DAY_PER_EMAIL, MAX_GUEST_COD_ORDERS_PER_DAY_PER_EMAIL);

export const isGuestCashOnDeliveryEnabled = () =>
  process.env.ENABLE_GUEST_COD?.trim().toLowerCase() === "true";

const assertGuestCashOnDeliveryEnabled = () => {
  if (!isGuestCashOnDeliveryEnabled()) {
    throw new Error("Plata la livrare pentru clienti guest este indisponibila momentan.");
  }
};

const assertAllowedGuestCodEmail = (email: string) => {
  if (isDisposableEmailAddress(email)) {
    throw new Error("Adresele de email temporare nu sunt acceptate pentru plata la livrare.");
  }
};

const getRecentVerificationCount = async (email: string) => {
  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [row] = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(guestCodVerifications)
    .where(
      and(
        eq(guestCodVerifications.email, email),
        gt(guestCodVerifications.createdAt, sinceIso),
      ),
    );

  return Number(row?.count ?? 0);
};

const assertGuestCodOrderQuotasTx = async (tx: DbTransaction, args: {
  checkoutOwnerId: string;
  email: string;
  trustedClientIp: string | null;
}) => {
  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [activeByEmailRows, activeByOwnerRows, dailyByEmailRows, dailyByIpRows] =
    await Promise.all([
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(comenzi)
        .innerJoin(plati, eq(plati.comandaId, comenzi.id))
        .where(
          and(
            eq(comenzi.esteGuest, true),
            eq(comenzi.emailVizitator, args.email),
            eq(plati.metoda, "cash_on_delivery"),
            inArray(comenzi.status, ACTIVE_GUEST_COD_ORDER_STATUSES),
          ),
        ),
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(comenzi)
        .innerJoin(plati, eq(plati.comandaId, comenzi.id))
        .where(
          and(
            eq(comenzi.esteGuest, true),
            eq(comenzi.checkoutOwnerId, args.checkoutOwnerId),
            eq(plati.metoda, "cash_on_delivery"),
            inArray(comenzi.status, ACTIVE_GUEST_COD_ORDER_STATUSES),
          ),
        ),
      tx
        .select({ count: sql<number>`count(*)::int` })
        .from(comenzi)
        .innerJoin(plati, eq(plati.comandaId, comenzi.id))
        .where(
          and(
            eq(comenzi.esteGuest, true),
            eq(comenzi.emailVizitator, args.email),
            eq(plati.metoda, "cash_on_delivery"),
            gt(comenzi.createdAt, sinceIso),
          ),
        ),
      args.trustedClientIp
        ? tx
            .select({ count: sql<number>`count(*)::int` })
            .from(plati)
            .where(
              and(
                eq(plati.metoda, "cash_on_delivery"),
                eq(plati.clientIp, args.trustedClientIp),
                gt(plati.createdAt, sinceIso),
              ),
            )
        : Promise.resolve([{ count: 0 }]),
    ]);

  if (Number(activeByEmailRows[0]?.count ?? 0) >= getMaxActiveOrdersPerEmail()) {
    throw new Error("Exista deja o comanda activa cu plata la livrare pe acest email.");
  }

  if (Number(activeByOwnerRows[0]?.count ?? 0) >= 1) {
    throw new Error("Exista deja o comanda activa cu plata la livrare pentru aceasta sesiune.");
  }

  if (Number(dailyByEmailRows[0]?.count ?? 0) >= getMaxOrdersPerDayPerEmail()) {
    throw new Error("Ai atins limita zilnica pentru comenzi guest cu plata la livrare.");
  }

  if (
    args.trustedClientIp &&
    Number(dailyByIpRows[0]?.count ?? 0) >= MAX_GUEST_COD_ORDERS_PER_DAY_PER_IP
  ) {
    throw new Error("Au fost atinse prea multe comenzi guest cu plata la livrare de pe aceasta conexiune.");
  }
};

export const requestGuestCodVerification = async (input: {
  email: string;
  checkoutOwnerId: string;
}) => {
  assertGuestCashOnDeliveryEnabled();

  const checkoutOwnerId = input.checkoutOwnerId.trim();
  if (!checkoutOwnerId) {
    throw new Error("Sesiunea de checkout este invalida.");
  }

  const email = normalizeEmail(input.email);
  assertAllowedGuestCodEmail(email);

  const recentCount = await getRecentVerificationCount(email);
  if (recentCount >= MAX_SENDS_PER_DAY) {
    throw new Error("Ai atins limita zilnica de coduri pentru plata la livrare.");
  }

  const code = generateVerificationCode();
  const expiresAt = new Date(Date.now() + getOtpTtlMinutes() * 60 * 1000).toISOString();
  const [verification] = await db
    .insert(guestCodVerifications)
    .values({
      checkoutOwnerId,
      email,
      codeHash: signValue("guest-cod-code", code),
      sendCount: recentCount + 1,
      expiresAt,
    })
    .returning({
      id: guestCodVerifications.id,
      expiresAt: guestCodVerifications.expiresAt,
    });

  const delivery = await sendGuestCodVerificationEmail({
    to: email,
    code,
    expiresAt,
  });

  if (!delivery.delivered) {
    await db
      .delete(guestCodVerifications)
      .where(eq(guestCodVerifications.id, verification.id));
    throw new Error("Emailul de verificare nu poate fi trimis momentan.");
  }

  return {
    verificationId: verification.id,
    expiresAt: toIso(verification.expiresAt),
  };
};

export const verifyGuestCodVerification = async (input: {
  verificationId: number;
  code: string;
  checkoutOwnerId: string;
}) => {
  assertGuestCashOnDeliveryEnabled();

  const verificationId = Math.trunc(Number(input.verificationId));
  if (!Number.isInteger(verificationId) || verificationId <= 0) {
    throw new Error("Cererea de verificare este invalida.");
  }

  const code = verificationCodeSchema.parse(input.code);
  const checkoutOwnerId = input.checkoutOwnerId.trim();
  if (!checkoutOwnerId) {
    throw new Error("Sesiunea de checkout este invalida.");
  }

  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        id: guestCodVerifications.id,
        checkoutOwnerId: guestCodVerifications.checkoutOwnerId,
        email: guestCodVerifications.email,
        codeHash: guestCodVerifications.codeHash,
        attempts: guestCodVerifications.attempts,
        expiresAt: guestCodVerifications.expiresAt,
        verifiedAt: guestCodVerifications.verifiedAt,
        consumedAt: guestCodVerifications.consumedAt,
      })
      .from(guestCodVerifications)
      .where(eq(guestCodVerifications.id, verificationId))
      .limit(1);

    if (!row || row.checkoutOwnerId !== checkoutOwnerId) {
      throw new Error("Cererea de verificare nu a fost gasita.");
    }

    const nowIso = new Date().toISOString();
    if (row.consumedAt && toIso(row.consumedAt) <= nowIso) {
      throw new Error("Acest cod a fost deja folosit. Solicita unul nou.");
    }

    if (toIso(row.expiresAt) <= nowIso) {
      throw new Error("Codul de verificare a expirat. Solicita unul nou.");
    }

    if ((row.attempts ?? 0) >= MAX_VERIFY_ATTEMPTS) {
      throw new Error("Ai depasit numarul maxim de incercari pentru acest cod.");
    }

    if (row.verifiedAt) {
      return {
        verificationId: row.id,
        email: row.email,
        expiresAt: toIso(row.expiresAt),
        token: buildVerificationToken({
          verificationId: row.id,
          checkoutOwnerId: row.checkoutOwnerId,
          email: row.email,
          expiresAt: toIso(row.expiresAt),
        }),
      };
    }

    const expectedHash = signValue("guest-cod-code", code);
    if (!constantTimeEqual(expectedHash, row.codeHash)) {
      await tx
        .update(guestCodVerifications)
        .set({
          attempts: (row.attempts ?? 0) + 1,
        })
        .where(eq(guestCodVerifications.id, verificationId));

      throw new Error("Codul de verificare este invalid.");
    }

    await tx
      .update(guestCodVerifications)
      .set({
        verifiedAt: nowIso,
      })
      .where(eq(guestCodVerifications.id, verificationId));

    return {
      verificationId: row.id,
      email: row.email,
      expiresAt: toIso(row.expiresAt),
      token: buildVerificationToken({
        verificationId: row.id,
        checkoutOwnerId: row.checkoutOwnerId,
        email: row.email,
        expiresAt: toIso(row.expiresAt),
      }),
    };
  });
};

export type PreparedGuestCodVerification = {
  verificationId: number;
  checkoutOwnerId: string;
  email: string;
  expiresAt: string;
};

export const prepareGuestCodVerificationForCheckout = async (input: {
  token: string | null | undefined;
  checkoutOwnerId: string;
  email: string;
}) => {
  assertGuestCashOnDeliveryEnabled();

  const token = input.token?.trim();
  if (!token) {
    throw new Error("Confirma emailul inainte sa alegi plata la livrare.");
  }

  const parsedToken = parseVerificationToken(token);
  const checkoutOwnerId = input.checkoutOwnerId.trim();
  const email = normalizeEmail(input.email);

  if (parsedToken.checkoutOwnerId !== checkoutOwnerId) {
    throw new Error("Verificarea COD nu apartine acestei sesiuni de checkout.");
  }

  if (parsedToken.email !== email) {
    throw new Error("Emailul verificat nu corespunde cu emailul checkout-ului.");
  }

  if (new Date(parsedToken.expiresAt).getTime() <= Date.now()) {
    throw new Error("Verificarea pentru plata la livrare a expirat. Solicita un cod nou.");
  }

  const [row] = await db
    .select({
      id: guestCodVerifications.id,
      checkoutOwnerId: guestCodVerifications.checkoutOwnerId,
      email: guestCodVerifications.email,
      expiresAt: guestCodVerifications.expiresAt,
      verifiedAt: guestCodVerifications.verifiedAt,
      consumedAt: guestCodVerifications.consumedAt,
    })
    .from(guestCodVerifications)
    .where(eq(guestCodVerifications.id, parsedToken.verificationId))
    .limit(1);

  if (!row || row.checkoutOwnerId !== checkoutOwnerId || row.email !== email) {
    throw new Error("Verificarea pentru plata la livrare nu a fost gasita.");
  }

  if (!row.verifiedAt) {
    throw new Error("Emailul pentru plata la livrare nu a fost confirmat.");
  }

  if (row.consumedAt) {
    throw new Error("Verificarea pentru plata la livrare a fost deja folosita.");
  }

  if (new Date(toIso(row.expiresAt)).getTime() <= Date.now()) {
    throw new Error("Verificarea pentru plata la livrare a expirat. Solicita un cod nou.");
  }

  return {
    verificationId: row.id,
    checkoutOwnerId,
    email,
    expiresAt: toIso(row.expiresAt),
  };
};

export const consumeGuestCodVerificationTx = async (tx: DbTransaction, args: {
  verification: PreparedGuestCodVerification;
  trustedClientIp: string | null;
}) => {
  await assertGuestCodOrderQuotasTx(tx, {
    checkoutOwnerId: args.verification.checkoutOwnerId,
    email: args.verification.email,
    trustedClientIp: args.trustedClientIp,
  });

  const nowIso = new Date().toISOString();
  const [row] = await tx
    .select({
      id: guestCodVerifications.id,
      checkoutOwnerId: guestCodVerifications.checkoutOwnerId,
      email: guestCodVerifications.email,
      expiresAt: guestCodVerifications.expiresAt,
      verifiedAt: guestCodVerifications.verifiedAt,
      consumedAt: guestCodVerifications.consumedAt,
    })
    .from(guestCodVerifications)
    .where(eq(guestCodVerifications.id, args.verification.verificationId))
    .limit(1);

  if (
    !row ||
    row.checkoutOwnerId !== args.verification.checkoutOwnerId ||
    row.email !== args.verification.email ||
    !row.verifiedAt ||
    row.consumedAt ||
    toIso(row.expiresAt) <= nowIso
  ) {
    throw new Error("Verificarea pentru plata la livrare nu mai este valida.");
  }

  const consumed = await tx
    .update(guestCodVerifications)
    .set({
      consumedAt: nowIso,
    })
    .where(
      and(
        eq(guestCodVerifications.id, args.verification.verificationId),
        sql`${guestCodVerifications.consumedAt} is null`,
      ),
    )
    .returning({ id: guestCodVerifications.id, consumedAt: guestCodVerifications.consumedAt });

  if (consumed.length === 0) {
    throw new Error("Verificarea pentru plata la livrare nu mai este valida.");
  }

  return consumed[0];
};
