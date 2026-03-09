"use server";

import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { getAuthenticatedUserId } from "@/lib/server/auth-session";
import { getEffectiveUserId } from "@/lib/server/user-context";
import { startCheckoutPayment } from "@/lib/services/checkout";

const checkoutMutationGuard = createAdminMutationGuard({
  scope: "checkout-start",
  maxPayloadBytes: 16 * 1024,
  perClientMax: 6,
  globalMax: 120,
});

const toSafeCheckoutErrorMessage = (error: unknown) => {
  if (!(error instanceof Error) || !error.message.trim()) {
    return "Nu am putut iniția checkout-ul MAIB.";
  }

  const message = error.message.trim();
  if (message.startsWith("Failed query:")) {
    console.error({
      scope: "checkout-start",
      event: "database_schema_mismatch",
      message,
    });
    return "Checkout-ul nu poate fi inițiat momentan. Aplică migrațiile bazei de date și reîncearcă.";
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
    return {
      ok: false as const,
      message: toSafeCheckoutErrorMessage(error),
    };
  }
};
