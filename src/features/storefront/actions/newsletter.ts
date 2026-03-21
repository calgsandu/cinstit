"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { abonatiNewsletter } from "@/lib/db/schema";
import { sendNewsletterWelcomeEmail } from "@/lib/notifications/newsletter-welcome";
import {
  createPublicMutationGuard,
  PublicMutationError,
} from "@/lib/security/public-mutation";

const newsletterMutationGuard = createPublicMutationGuard({
  scope: "newsletter",
  maxPayloadBytes: 2 * 1024,
  perClientMax: 5,
  globalMax: 200,
});

const SUCCESS_MESSAGE =
  "Te-ai abonat cu succes. Verifica inbox-ul pentru mesajul de bun venit.";
const SUCCESS_DELAYED_MESSAGE =
  "Te-ai abonat cu succes. Mesajul de bun venit poate ajunge cu o mica intarziere.";
const ALREADY_SUBSCRIBED_MESSAGE =
  "Aceasta adresa este deja abonata la newsletter.";

const subscribeSchema = z.object({
  email: z.string().trim().email("Adresa de email nu este valida."),
});

export const subscribeToNewsletterAction = async (input: { email: string }) => {
  try {
    const parsed = subscribeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false as const,
        message: parsed.error.issues[0]?.message || "Date invalide.",
      };
    }

    const email = parsed.data.email.trim().toLowerCase();

    const result = await newsletterMutationGuard.run(
      {
        action: "subscribeToNewsletterAction",
        payload: { email },
        rateLimitKey: "newsletter",
        idempotencyKey: `newsletter:${email}`,
      },
      async () => {
        const [existingSubscriber] = await db
          .select({
            id: abonatiNewsletter.id,
            welcomeEmailSentAt: abonatiNewsletter.welcomeEmailSentAt,
          })
          .from(abonatiNewsletter)
          .where(eq(abonatiNewsletter.email, email))
          .limit(1);

        if (existingSubscriber) {
          return {
            type: "already-subscribed" as const,
          };
        }

        const inserted = await db
          .insert(abonatiNewsletter)
          .values({
            email,
          })
          .onConflictDoNothing()
          .returning({ id: abonatiNewsletter.id });

        if (inserted.length === 0) {
          return {
            type: "already-subscribed" as const,
          };
        }

        const emailResult = await sendNewsletterWelcomeEmail({
          to: email,
        });

        if (!emailResult.delivered) {
          return {
            type: "subscribed" as const,
            welcomeEmailDelivered: false,
          };
        }

        await db
          .update(abonatiNewsletter)
          .set({
            welcomeEmailSentAt: new Date().toISOString(),
          })
          .where(eq(abonatiNewsletter.email, email));

        return {
          type: "subscribed" as const,
          welcomeEmailDelivered: true,
        };
      },
    );

    if (result.type === "already-subscribed") {
      return {
        ok: true as const,
        status: "info" as const,
        message: ALREADY_SUBSCRIBED_MESSAGE,
      };
    }

    return {
      ok: true as const,
      status: "success" as const,
      message: result.welcomeEmailDelivered
        ? SUCCESS_MESSAGE
        : SUCCESS_DELAYED_MESSAGE,
    };
  } catch (error) {
    console.error({
      scope: "newsletter",
      event: "subscribe_failed",
      message: error instanceof Error ? error.message : String(error),
    });

    if (error instanceof PublicMutationError) {
      return {
        ok: false as const,
        status: "error" as const,
        message: error.message,
      };
    }

    return {
      ok: false as const,
      status: "error" as const,
      message:
        "Abonarea nu a putut fi finalizata acum. Verifica adresa de email si incearca din nou peste cateva momente.",
    };
  }
};
