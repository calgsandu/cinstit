"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { abonatiNewsletter } from "@/lib/db/schema";
import { createAdminMutationGuard } from "@/lib/security/admin-mutation";
import { sendAdminNewsletterBroadcast } from "@/lib/notifications/admin-newsletter-base";
import { NEWSLETTER_UNSUBSCRIBE_SOURCE_ADMIN } from "@/lib/notifications/newsletter-compliance";
import { assertAuthenticatedAdminUser } from "@/lib/server/admin-auth";
import { recordAdminAuditLog } from "@/lib/server/admin-audit";
import { getEligibleNewsletterRecipients } from "@/features/admin-newsletter/server/admin-newsletter";

const newsletterPath = "/dashboard/newsletter";
const mutationGuard = createAdminMutationGuard({
  scope: "admin-newsletter",
  authorize: assertAuthenticatedAdminUser,
  maxPayloadBytes: 512 * 1024,
  perClientMax: 5,
  globalMax: 20,
});
const logAction = mutationGuard.log;

const sendNewsletterSchema = z.object({
  recipients: z.array(z.string().trim().email()).min(1).max(500),
  subject: z.string().trim().min(3).max(200),
  text: z.string().trim().min(10).max(120_000),
  html: z.string().trim().min(20).max(500_000),
});
const unsubscribeNewsletterSchema = z.object({
  subscriberId: z.coerce.number().int().positive(),
});

export const sendAdminNewsletterAction = async (payload: {
  recipients: string[];
  subject: string;
  text: string;
  html: string;
}) => {
  const input = sendNewsletterSchema.parse(payload);

  return mutationGuard.runIdempotent(
    {
      action: "sendAdminNewsletterAction",
      payload: {
        recipients: input.recipients,
        subject: input.subject,
      },
      rateLimitKey:
        input.recipients.length === 1 ? input.recipients[0] : "newsletter-broadcast",
      idempotencyKey: JSON.stringify({
        recipients: input.recipients,
        subject: input.subject,
        text: input.text,
        html: input.html,
      }),
    },
    async () => {
      try {
        const adminUser = await assertAuthenticatedAdminUser();
        const { validRecipients, invalidRecipients } =
          await getEligibleNewsletterRecipients(input.recipients);

        if (invalidRecipients.length > 0) {
          return {
            ok: false as const,
            message:
              "Una sau mai multe adrese selectate nu mai sunt abonate activ la newsletter.",
          };
        }

        const result = await sendAdminNewsletterBroadcast({
          ...input,
          recipients: validRecipients,
        });

        if (result.attempted === 0) {
          return {
            ok: false as const,
            message: "Nu exista destinatari pentru trimitere.",
          };
        }

        if (result.delivered === 0 && result.notConfigured > 0) {
          return {
            ok: false as const,
            message:
              "Trimiterea nu este configurata pe server. Verifica setarile Resend si adresele FROM/REPLY-TO.",
          };
        }

        await recordAdminAuditLog({
          actorUserId: adminUser.id,
          action:
            input.recipients.length === 1
              ? "newsletter_sent_single"
              : "newsletter_sent_bulk",
          targetType: "newsletter",
          targetId:
            input.recipients.length === 1
              ? input.recipients[0]
              : `bulk:${input.recipients.length}`,
          before: {
            recipients: input.recipients.length,
          },
          after: {
            attempted: result.attempted,
            delivered: result.delivered,
            notConfigured: result.notConfigured,
            failedRecipients: result.failedRecipients,
          },
        });

        revalidatePath(newsletterPath);
        logAction("sendAdminNewsletter", "success", {
          recipients: input.recipients.length,
          delivered: result.delivered,
          failed: result.failedRecipients.length,
        });

        if (result.failedRecipients.length > 0) {
          return {
            ok: true as const,
            message: `Au fost trimise ${result.delivered} emailuri, dar ${result.failedRecipients.length} au esuat.`,
          };
        }

        return {
          ok: true as const,
          message:
            result.delivered === 1
              ? "Emailul a fost trimis."
              : `Au fost trimise ${result.delivered} emailuri.`,
        };
      } catch (error) {
        logAction("sendAdminNewsletter", "error", {
          recipients: input.recipients.length,
          message: error instanceof Error ? error.message : "unknown_error",
        });

        return {
          ok: false as const,
          message:
            error instanceof Error
              ? error.message
              : "Trimiterea newsletter-ului a esuat.",
        };
      }
    },
  );
};

export const unsubscribeNewsletterSubscriberAction = async (payload: {
  subscriberId: number;
}) => {
  const input = unsubscribeNewsletterSchema.parse(payload);

  return mutationGuard.runIdempotent(
    {
      action: "unsubscribeNewsletterSubscriberAction",
      payload: input,
      rateLimitKey: `newsletter-unsubscribe:${input.subscriberId}`,
      idempotencyKey: JSON.stringify(input),
    },
    async () => {
      const adminUser = await assertAuthenticatedAdminUser();
      const [subscriber] = await db
        .select({
          id: abonatiNewsletter.id,
          email: abonatiNewsletter.email,
          unsubscribedAt: abonatiNewsletter.unsubscribedAt,
        })
        .from(abonatiNewsletter)
        .where(eq(abonatiNewsletter.id, input.subscriberId))
        .limit(1);

      if (!subscriber) {
        return {
          ok: false as const,
          message: "Abonatul nu a fost gasit.",
        };
      }

      if (subscriber.unsubscribedAt) {
        return {
          ok: true as const,
          message: "Abonatul este deja dezabonat.",
        };
      }

      await db
        .update(abonatiNewsletter)
        .set({
          unsubscribedAt: new Date().toISOString(),
          unsubscribeSource: NEWSLETTER_UNSUBSCRIBE_SOURCE_ADMIN,
        })
        .where(
          and(
            eq(abonatiNewsletter.id, input.subscriberId),
            isNull(abonatiNewsletter.unsubscribedAt),
          ),
        );

      await recordAdminAuditLog({
        actorUserId: adminUser.id,
        action: "newsletter_subscriber_unsubscribed_admin",
        targetType: "newsletter",
        targetId: subscriber.email,
        before: {
          unsubscribedAt: null,
        },
        after: {
          unsubscribedAt: "now",
          unsubscribeSource: NEWSLETTER_UNSUBSCRIBE_SOURCE_ADMIN,
        },
      });

      revalidatePath(newsletterPath);

      return {
        ok: true as const,
        message: `Abonatul ${subscriber.email} a fost dezabonat.`,
      };
    },
  );
};
