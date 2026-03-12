"use server";

import { z } from "zod";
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

  try {
    const result = await sendNewsletterWelcomeEmail({
      to: parsed.data.email,
    });

    if (!result.delivered) {
      return {
        ok: false as const,
        message: "Serviciul de email nu este configurat.",
      };
    }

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
