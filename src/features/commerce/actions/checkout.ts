"use server";

import { revalidateTag } from "next/cache";
import { ZodError } from "zod";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getEffectiveUserId } from "@/lib/server/user-context";
import { startCheckoutPayment } from "@/features/commerce/server/checkout";
import {
  requestGuestCodVerification,
  verifyGuestCodVerification,
} from "@/features/commerce/server/guest-cod-verification";
import { STOREFRONT_HOME_CACHE_TAG } from "@/features/storefront/cache";
import { purgeCloudflareStorefrontCache } from "@/lib/cloudflare/cache";

const checkoutMutationGuard = createPublicMutationGuard({
  scope: "checkout-start",
  maxPayloadBytes: 16 * 1024,
  perClientMax: 6,
  globalMax: 120,
});
const guestCodRequestGuard = createPublicMutationGuard({
  scope: "guest-cod-request",
  maxPayloadBytes: 4 * 1024,
  perClientMax: 5,
  globalMax: 80,
});
const guestCodVerifyGuard = createPublicMutationGuard({
  scope: "guest-cod-verify",
  maxPayloadBytes: 4 * 1024,
  perClientMax: 8,
  globalMax: 120,
});

const getIdempotencyKeyFromPayload = (payload: unknown) => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const candidate =
    "idempotencyKey" in payload && typeof payload.idempotencyKey === "string"
      ? payload.idempotencyKey.trim()
      : "";

  return candidate || null;
};

const getNormalizedPayloadEmail = (payload: unknown) => {
  if (!payload || typeof payload !== "object") {
    return "no-email";
  }

  const candidate =
    "email" in payload && typeof payload.email === "string"
      ? payload.email.trim().toLowerCase()
      : "";

  return candidate || "no-email";
};

const describeDatabaseError = (error: Error) => {
  const cause =
    typeof error === "object" && error !== null && "cause" in error
      ? (error as Error & { cause?: unknown }).cause
      : undefined;

  if (!cause || typeof cause !== "object") {
    return null;
  }

  const dbError = cause as {
    message?: string;
    detail?: string;
    hint?: string;
    code?: string;
    constraint_name?: string;
  };

  const fragments = [
    dbError.message?.trim(),
    dbError.detail?.trim(),
    dbError.hint?.trim(),
    dbError.code ? `code=${dbError.code}` : null,
    dbError.constraint_name ? `constraint=${dbError.constraint_name}` : null,
  ].filter(Boolean);

  return fragments.length > 0 ? fragments.join(" | ") : null;
};

const extractStructuredErrorMessage = (error: unknown) => {
  if (error instanceof ZodError) {
    return error.issues[0]?.message?.trim() || null;
  }

  if (!(error instanceof Error)) {
    return null;
  }

  try {
    const parsed = JSON.parse(error.message) as
      | Array<{ message?: unknown }>
      | { message?: unknown };

    if (Array.isArray(parsed)) {
      for (const issue of parsed) {
        if (typeof issue?.message === "string" && issue.message.trim()) {
          return issue.message.trim();
        }
      }
      return null;
    }

    return typeof parsed.message === "string" && parsed.message.trim()
      ? parsed.message.trim()
      : null;
  } catch {
    return null;
  }
};

const toSafeCheckoutErrorMessage = (error: unknown) => {
  if (!(error instanceof Error) || !error.message.trim()) {
    return "Nu am putut iniția checkout-ul MAIB.";
  }

  const structuredMessage = extractStructuredErrorMessage(error);
  if (structuredMessage) {
    return structuredMessage;
  }

  const message = error.message.trim();
  if (message.startsWith("Failed query:")) {
    const dbDetails = describeDatabaseError(error);
    console.error({
      scope: "checkout-start",
      event: "database_query_failed",
      message,
      dbDetails,
    });

    if (message.includes("duplicate key")) {
      return "Cererea de checkout a fost deja înregistrată. Reîncarcă pagina și încearcă din nou.";
    }

    if (message.includes("violates foreign key constraint")) {
      return "Unele date din coș sau adresă nu mai sunt valide. Reîncarcă pagina și reîncearcă.";
    }

    if (message.includes("violates not-null constraint")) {
      return "Lipsește o informație necesară pentru comandă. Verifică datele și reîncearcă.";
    }

    if (process.env.NODE_ENV !== "production") {
      return dbDetails ? `${message} | ${dbDetails}` : message;
    }

    return "Checkout-ul nu poate fi inițiat momentan din cauza unei erori de bază de date. Reîncarcă pagina și reîncearcă.";
  }

  return message;
};

export const startCheckoutAction = async (payload: unknown) => {
  try {
    const checkoutOwnerId = await getEffectiveUserId();
    const result = await checkoutMutationGuard.run(
      {
        action: "startCheckoutAction",
        payload,
        rateLimitKey: `checkout:${checkoutOwnerId}:${getNormalizedPayloadEmail(payload)}`,
        idempotencyKey: getIdempotencyKeyFromPayload(payload),
      },
      async () => {
        const authUserId = await getAuthenticatedUserId();

        return startCheckoutPayment({
          checkoutOwnerId,
          authUserId,
          payload,
        });
      },
    );
    revalidateTag(STOREFRONT_HOME_CACHE_TAG, "max");
    void purgeCloudflareStorefrontCache();

    return {
      ok: true as const,
      ...result,
    };
  } catch (error) {
    console.error({
      scope: "checkout-start",
      event: "checkout_start_failed",
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });

    return {
      ok: false as const,
      message: toSafeCheckoutErrorMessage(error),
    };
  }
};

const getValidatedCheckoutOwnerId = async (checkoutOwnerId: string) => {
  const effectiveUserId = await getEffectiveUserId();
  const normalizedRequestedOwner = checkoutOwnerId.trim();

  if (!normalizedRequestedOwner || normalizedRequestedOwner !== effectiveUserId) {
    throw new Error("Sesiunea de checkout nu corespunde identitatii curente.");
  }

  return effectiveUserId;
};

export const requestGuestCodVerificationAction = async (payload: {
  email: string;
  checkoutOwnerId: string;
}) => {
  try {
    return await guestCodRequestGuard.run(
      {
        action: "requestGuestCodVerificationAction",
        payload,
        rateLimitKey: payload.email.trim().toLowerCase(),
      },
      async () => {
        const [authUserId, checkoutOwnerId] = await Promise.all([
          getAuthenticatedUserId(),
          getValidatedCheckoutOwnerId(payload.checkoutOwnerId),
        ]);

        if (authUserId) {
          throw new Error("Verificarea COD este necesara doar pentru clienti guest.");
        }

        const result = await requestGuestCodVerification({
          email: payload.email,
          checkoutOwnerId,
        });

        return {
          ok: true as const,
          ...result,
        };
      },
    );
  } catch (error) {
    return {
      ok: false as const,
      message:
        error instanceof Error
          ? error.message
          : "Nu am putut trimite codul pentru plata la livrare.",
    };
  }
};

export const verifyGuestCodVerificationAction = async (payload: {
  verificationId: number;
  code: string;
  checkoutOwnerId: string;
}) => {
  try {
    return await guestCodVerifyGuard.run(
      {
        action: "verifyGuestCodVerificationAction",
        payload: {
          verificationId: payload.verificationId,
          checkoutOwnerId: payload.checkoutOwnerId,
        },
        rateLimitKey: `${payload.checkoutOwnerId}:${payload.verificationId}`,
      },
      async () => {
        const [authUserId, checkoutOwnerId] = await Promise.all([
          getAuthenticatedUserId(),
          getValidatedCheckoutOwnerId(payload.checkoutOwnerId),
        ]);

        if (authUserId) {
          throw new Error("Verificarea COD este necesara doar pentru clienti guest.");
        }

        const result = await verifyGuestCodVerification({
          verificationId: payload.verificationId,
          code: payload.code,
          checkoutOwnerId,
        });

        return {
          ok: true as const,
          ...result,
        };
      },
    );
  } catch (error) {
    return {
      ok: false as const,
      message:
        error instanceof Error
          ? error.message
          : "Nu am putut confirma codul pentru plata la livrare.",
    };
  }
};
