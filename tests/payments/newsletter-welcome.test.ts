import assert from "node:assert/strict";
import test from "node:test";

test("buildNewsletterWelcomeEmail includes welcome and site details", async () => {
  process.env.NEWSLETTER_UNSUBSCRIBE_SECRET = "test-newsletter-secret";
  const { buildNewsletterWelcomeEmail } = await import(
    "../../src/lib/notifications/newsletter-welcome"
  );
  const email = buildNewsletterWelcomeEmail({
    to: "client@example.com",
  });

  assert.match(email.subject, /newsletter/i);
  assert.match(email.text, /Te-ai abonat cu succes/);
  assert.match(email.text, /client@example.com/);
  assert.match(email.html, /Bine ai venit/);
  assert.match(email.html, /Vezi noutatile/);
  assert.match(email.html, /api\/newsletter\/unsubscribe/);
});
