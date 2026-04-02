import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { abonatiNewsletter } from "@/lib/db/schema";
import {
  NEWSLETTER_UNSUBSCRIBE_SOURCE_SELF_SERVICE,
  verifyNewsletterUnsubscribeToken,
} from "@/lib/notifications/newsletter-compliance";
import { companyProfile } from "@/lib/site/compliance";

const buildRedirectUrl = (status: "success" | "invalid" | "error") =>
  new URL(
    `/newsletter/dezabonare?status=${status}`,
    companyProfile.websiteUrl.replace(/\/$/, ""),
  );

export async function GET(request: Request) {
  const url = new URL(request.url);
  const email = url.searchParams.get("email")?.trim().toLowerCase() ?? "";
  const token = url.searchParams.get("token")?.trim() ?? "";

  if (!email || !token || !verifyNewsletterUnsubscribeToken(email, token)) {
    return NextResponse.redirect(buildRedirectUrl("invalid"));
  }

  try {
    await db
      .update(abonatiNewsletter)
      .set({
        unsubscribedAt: new Date().toISOString(),
        unsubscribeSource: NEWSLETTER_UNSUBSCRIBE_SOURCE_SELF_SERVICE,
      })
      .where(eq(abonatiNewsletter.email, email));

    return NextResponse.redirect(buildRedirectUrl("success"));
  } catch (error) {
    console.error({
      scope: "newsletter-unsubscribe-route",
      event: "failed",
      message: error instanceof Error ? error.message : String(error),
    });

    return NextResponse.redirect(buildRedirectUrl("error"));
  }
}
