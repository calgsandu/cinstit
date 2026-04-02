import { and, count, desc, ilike, inArray, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { abonatiNewsletter } from "@/lib/db/schema";
import { buildPaginationMeta } from "@/lib/pagination";

export const getEligibleNewsletterRecipients = async (recipients: string[]) => {
  const normalizedRecipients = [...new Set(
    recipients.map((entry) => entry.trim().toLowerCase()).filter(Boolean),
  )];

  if (normalizedRecipients.length === 0) {
    return {
      validRecipients: [],
      invalidRecipients: [],
    };
  }

  const rows = await db
    .select({ email: abonatiNewsletter.email })
    .from(abonatiNewsletter)
    .where(
      and(
        inArray(abonatiNewsletter.email, normalizedRecipients),
        isNull(abonatiNewsletter.unsubscribedAt),
      ),
    );

  const validRecipientSet = new Set(rows.map((row) => row.email));

  return {
    validRecipients: normalizedRecipients.filter((email) =>
      validRecipientSet.has(email),
    ),
    invalidRecipients: normalizedRecipients.filter(
      (email) => !validRecipientSet.has(email),
    ),
  };
};

export const getAdminNewsletterPageDataPaginated = async ({
  page,
  pageSize,
  q,
}: {
  page: number;
  pageSize: number;
  q?: string;
}) => {
  const searchTerm = q?.trim() ?? "";
  const whereClause = and(
    isNull(abonatiNewsletter.unsubscribedAt),
    searchTerm ? ilike(abonatiNewsletter.email, `%${searchTerm}%`) : undefined,
  );

  const [{ totalItems }] = await db
    .select({ totalItems: count() })
    .from(abonatiNewsletter)
    .where(whereClause);

  const pagination = buildPaginationMeta({
    page,
    pageSize,
    totalItems,
  });

  const subscribers = await db
    .select({
      id: abonatiNewsletter.id,
      email: abonatiNewsletter.email,
      subscribedAt: abonatiNewsletter.subscribedAt,
      createdAt: abonatiNewsletter.createdAt,
      welcomeEmailSentAt: abonatiNewsletter.welcomeEmailSentAt,
      unsubscribedAt: abonatiNewsletter.unsubscribedAt,
      unsubscribeSource: abonatiNewsletter.unsubscribeSource,
      consentSource: abonatiNewsletter.consentSource,
      consentTextVersion: abonatiNewsletter.consentTextVersion,
    })
    .from(abonatiNewsletter)
    .where(whereClause)
    .orderBy(desc(abonatiNewsletter.createdAt), desc(abonatiNewsletter.id))
    .limit(pagination.pageSize)
    .offset(pagination.offset);

  const [{ totalSubscribers }] = await db
    .select({ totalSubscribers: count() })
    .from(abonatiNewsletter)
    .where(isNull(abonatiNewsletter.unsubscribedAt));

  const [{ welcomeEmailsSent }] = await db
    .select({ welcomeEmailsSent: count() })
    .from(abonatiNewsletter)
    .where(
      and(
        isNull(abonatiNewsletter.unsubscribedAt),
        isNotNull(abonatiNewsletter.welcomeEmailSentAt),
      ),
    );

  const [{ unsubscribedTotal }] = await db
    .select({ unsubscribedTotal: count() })
    .from(abonatiNewsletter)
    .where(isNotNull(abonatiNewsletter.unsubscribedAt));

  const allEmails = await db
    .select({ email: abonatiNewsletter.email })
    .from(abonatiNewsletter)
    .where(isNull(abonatiNewsletter.unsubscribedAt))
    .orderBy(desc(abonatiNewsletter.createdAt), desc(abonatiNewsletter.id));

  return {
    subscribers,
    pagination,
    stats: {
      totalSubscribers,
      welcomeEmailsSent,
      filteredSubscribers: totalItems,
      unsubscribedTotal,
    },
    searchTerm,
    allEmails: allEmails.map((entry) => entry.email),
  };
};
