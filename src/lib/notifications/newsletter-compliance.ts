import { createHmac, timingSafeEqual } from "node:crypto";
import { companyProfile } from "../site/compliance";

export const NEWSLETTER_CONSENT_TEXT_VERSION = "newsletter-v1";
export const NEWSLETTER_CONSENT_SOURCE = "site_newsletter_form";
export const NEWSLETTER_UNSUBSCRIBE_SOURCE_SELF_SERVICE = "self_service_link";
export const NEWSLETTER_UNSUBSCRIBE_SOURCE_ADMIN = "admin_manual";

const normalizeNewsletterEmail = (value: string) => value.trim().toLowerCase();

const getNewsletterUnsubscribeSecret = () => {
  const secret =
    process.env.NEWSLETTER_UNSUBSCRIBE_SECRET?.trim() ||
    process.env.AUTH_SESSION_SECRET?.trim() ||
    process.env.NEON_AUTH_COOKIE_SECRET?.trim();

  if (!secret) {
    throw new Error(
      "Lipseste secretul pentru dezabonarea din newsletter. Seteaza NEWSLETTER_UNSUBSCRIBE_SECRET sau un secret de sesiune valid.",
    );
  }

  return secret;
};

export const buildNewsletterUnsubscribeToken = (email: string) =>
  createHmac("sha256", getNewsletterUnsubscribeSecret())
    .update(normalizeNewsletterEmail(email))
    .digest("base64url");

export const verifyNewsletterUnsubscribeToken = (
  email: string,
  token: string,
) => {
  const expected = Buffer.from(buildNewsletterUnsubscribeToken(email));
  const provided = Buffer.from(token.trim());

  if (expected.length !== provided.length) {
    return false;
  }

  return timingSafeEqual(expected, provided);
};

export const buildNewsletterUnsubscribeUrl = (email: string) => {
  const normalizedEmail = normalizeNewsletterEmail(email);
  const url = new URL(
    "/api/newsletter/unsubscribe",
    companyProfile.websiteUrl.replace(/\/$/, ""),
  );
  url.searchParams.set("email", normalizedEmail);
  url.searchParams.set("token", buildNewsletterUnsubscribeToken(normalizedEmail));
  return url.toString();
};
