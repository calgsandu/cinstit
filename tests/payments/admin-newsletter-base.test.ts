import assert from "node:assert/strict";
import test from "node:test";

test("buildAdminNewsletterBaseEmail reuses the shared email shell", async () => {
  process.env.NEWSLETTER_UNSUBSCRIBE_SECRET = "test-newsletter-secret";
  const { buildAdminNewsletterBaseEmail } = await import(
    "../../src/lib/notifications/admin-newsletter-base"
  );
  const email = buildAdminNewsletterBaseEmail();

  assert.match(email.subject, /newsletter/i);
  assert.match(email.text, /Adauga aici mesajul principal/i);
  assert.match(email.text, /Dezabonare:/i);
  assert.match(email.html, /Noutati de la/i);
  assert.match(email.html, /Mesaj principal/i);
  assert.match(email.html, /dezabona aici/i);
  assert.match(email.html, /og-image\.png/);
});
