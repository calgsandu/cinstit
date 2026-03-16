import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { emailuriBunVenitCont } from "@/lib/db/schema";
import { sendAccountWelcomeEmail } from "@/lib/notifications/account-welcome";
import { getNeonUserById } from "@/lib/server/neon-auth-users";

const normalizeEmail = (value?: string | null) => value?.trim().toLowerCase() || null;

export const ensureAccountWelcomeEmailForUser = async (userId: string) => {
  const normalizedUserId = userId.trim();
  if (!normalizedUserId) return;

  const user = await getNeonUserById(normalizedUserId);
  const email = normalizeEmail(user?.email);
  if (!user || !email) return;

  const claimed = await db
    .insert(emailuriBunVenitCont)
    .values({
      userId: normalizedUserId,
      email,
    })
    .onConflictDoNothing()
    .returning({ id: emailuriBunVenitCont.id });

  if (claimed.length === 0) return;

  try {
    const result = await sendAccountWelcomeEmail({
      to: email,
      name: user.name,
    });

    if (!result.delivered) {
      await db.delete(emailuriBunVenitCont).where(eq(emailuriBunVenitCont.userId, normalizedUserId));
      return;
    }

    await db
      .update(emailuriBunVenitCont)
      .set({
        sentAt: new Date().toISOString(),
      })
      .where(eq(emailuriBunVenitCont.userId, normalizedUserId));
  } catch (error) {
    await db.delete(emailuriBunVenitCont).where(eq(emailuriBunVenitCont.userId, normalizedUserId));
    console.error("Failed to send account welcome email", error);
  }
};
