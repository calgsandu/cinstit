"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { abonatiNewsletter } from "@/lib/db/schema";
import { sendNewsletterWelcomeEmail } from "@/lib/notifications/newsletter-welcome";

const subscribeSchema = z.object({
  email: z.string().trim().email("Adresa de email nu este valida."),
});

export const subscribeToNewsletterAction = async (input: { email: string }) => {
  const parsed = subscribeSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false as const,
      message: parsed.error.issues[0]?.message || "Date invalide.",
    };
  }

  const email = parsed.data.email.trim().toLowerCase();

  try {
    const inserted = await db
      .insert(abonatiNewsletter)
      .values({
        email,
      })
      .onConflictDoNothing()
      .returning({ id: abonatiNewsletter.id });

    if (inserted.length === 0) {
      return {
        ok: false as const,
        message: "Aceasta adresa de email este deja abonata la newsletter.",
      };
    }

    const result = await sendNewsletterWelcomeEmail({
      to: email,
    });

    if (!result.delivered) {
      return {
        ok: true as const,
        message: "Abonarea a fost salvata, dar serviciul de email nu este configurat acum.",
      };
    }

    await db
      .update(abonatiNewsletter)
      .set({
        welcomeEmailSentAt: new Date().toISOString(),
      })
      .where(eq(abonatiNewsletter.email, email));

    return {
      ok: true as const,
      message: "Abonarea a fost inregistrata. Verifica emailul pentru mesajul de bun venit.",
    };
  } catch (error) {
    return {
      ok: false as const,
      message:
        error instanceof Error ? error.message : "Abonarea a esuat. Incearca din nou.",
    };
  }
};
