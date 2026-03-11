import assert from "node:assert/strict";
import test from "node:test";
import { buildRefundConfirmationEmail } from "../../src/lib/notifications/refund-confirmation";

test("buildRefundConfirmationEmail includes order, refund amount and items", () => {
  const email = buildRefundConfirmationEmail({
    to: "client@example.com",
    orderPublicId: "cmd-456",
    refundAmount: 249.99,
    currency: "MDL",
    refundedAt: "2026-03-10T10:30:00.000Z",
    items: [
      {
        name: "Espressor",
        quantity: 1,
        lineTotal: 249.99,
        imageUrl: "/image.png",
      },
    ],
  });

  assert.match(email.subject, /cmd-456/);
  assert.match(email.text, /Suma rambursata/);
  assert.match(email.text, /Espressor/);
  assert.match(email.html, /a fost rambursata/);
  assert.match(email.html, /abcd\.png/);
  assert.match(email.html, /image\.png/);
});
