import assert from "node:assert/strict";
import test from "node:test";
import { buildNewsletterWelcomeEmail } from "../../src/lib/notifications/newsletter-welcome";

test("buildNewsletterWelcomeEmail includes welcome and site details", () => {
  const email = buildNewsletterWelcomeEmail({
    to: "client@example.com",
  });

  assert.match(email.subject, /newsletter/i);
  assert.match(email.text, /Te-ai abonat cu succes/);
  assert.match(email.text, /client@example.com/);
  assert.match(email.html, /Bine ai venit/);
  assert.match(email.html, /Vezi noutatile/);
  assert.match(email.html, /abcd\.png/);
});
