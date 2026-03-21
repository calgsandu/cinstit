"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { abonatiNewsletter } from "@/lib/db/schema";
import { sendNewsletterWelcomeEmail } from "@/lib/notifications/newsletter-welcome";
import { createPublicMutationGuard } from "@/lib/security/public-mutation";

const newsletterMutationGuard = createPublicMutationGuard({
  scope: "newsletter",
  maxPayloadBytes: 2 * 1024,
  perClientMax: 5,
  globalMax: 200,
});

const GENERIC_SUCCESS_MESSAGE =
  "Daca adresa este eligibila, abonarea va fi procesata si vei primi mesajul de bun venit.";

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

    await newsletterMutationGuard.run(
      {
        action: "subscribeToNewsletterAction",
        payload: { email },
        rateLimitKey: "newsletter",
        idempotencyKey: `newsletter:${email}`,
      },
      async () => {
        const inserted = await db
          .insert(abonatiNewsletter)
          .values({
            email,
          })
          .onConflictDoNothing()
          .returning({ id: abonatiNewsletter.id });

        if (inserted.length === 0) {
          return;
        }

        const result = await sendNewsletterWelcomeEmail({
          to: email,
        });

        if (!result.delivered) {
          return;
        }

        await db
          .update(abonatiNewsletter)
          .set({
            welcomeEmailSentAt: new Date().toISOString(),
          })
          .where(eq(abonatiNewsletter.email, email));
      },
    );

    return {
      ok: true as const,
      message: GENERIC_SUCCESS_MESSAGE,
    };
  } catch (error) {
    console.error({
      scope: "newsletter",
      event: "subscribe_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return {
      ok: false as const,
      message: "Abonarea nu a putut fi procesata acum. Incearca din nou.",
    };
  }
};
