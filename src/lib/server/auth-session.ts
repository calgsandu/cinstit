import { headers } from "next/headers";
import { auth } from "@/lib/server/auth";
import { isUserSessionBlocked } from "@/lib/server/session-invalidation";

/**
 * Citeste sesiunea utilizatorului curent.
 *
 * Inainte de migrare, aici se facea un fetch HTTP catre /get-session al
 * serviciului Neon Auth, pentru fiecare cerere. Acum sesiunea se valideaza
 * local, direct in Postgres.
 *
 * Verificarea blocklistului sta aici, nu in middleware: asta e singurul punct
 * prin care trece tot auth-ul aplicatiei (pagini, server actions, rute API),
 * deci un ban prinde peste tot, nu doar pe rutele protejate de middleware.
 *
 * Nu folosim cookie cache (e dezactivat implicit in Better Auth): altfel
 * getSession ar incerca sa scrie un cookie, ceea ce arunca in Server
 * Components, unde contextul este read-only.
 */
export const getAuthenticatedUserId = async (): Promise<string | null> => {
  try {
    const headerStore = await headers();
    const session = await auth.api.getSession({ headers: headerStore });
    const userId = session?.user?.id?.trim();

    if (!userId || isUserSessionBlocked(userId)) {
      return null;
    }

    return userId;
  } catch (error) {
    console.error("[auth-session] error:", error);
    return null;
  }
};
