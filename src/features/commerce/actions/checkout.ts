"use server";

import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getEffectiveUserId } from "@/lib/server/user-context";
import { startCheckoutPayment } from "@/features/commerce/server/checkout";

const checkoutMutationGuard = createAdminMutationGuard({
  scope: "checkout-start",
  maxPayloadBytes: 16 * 1024,
  perClientMax: 6,
  globalMax: 120,
});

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

const toSafeCheckoutErrorMessage = (error: unknown) => {
  if (!(error instanceof Error) || !error.message.trim()) {
    return "Nu am putut iniția checkout-ul MAIB.";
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
    await checkoutMutationGuard.enforce({
      action: "startCheckoutAction",
      payload,
      rateLimitKey: "checkout",
    });

    const [checkoutOwnerId, authUserId] = await Promise.all([
      getEffectiveUserId(),
      getAuthenticatedUserId(),
    ]);

    const result = await startCheckoutPayment({
      checkoutOwnerId,
      authUserId,
      payload,
    });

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
