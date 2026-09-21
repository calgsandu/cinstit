"use client";

import { createAuthClient } from "better-auth/react";

/**
 * Serverul de auth ruleaza acum in aceeasi aplicatie, pe /api/auth, deci
 * clientul foloseste originea curenta. Numele metodelor sunt neschimbate fata
 * de Neon Auth (signIn.email, signUp.email, signIn.social, signOut, useSession,
 * getSession, requestPasswordReset, resetPassword) — Neon Auth era Better Auth.
 */
export const authClient = createAuthClient();
