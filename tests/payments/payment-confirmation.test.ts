import assert from "node:assert/strict";
import test from "node:test";
import { buildPaymentConfirmationEmail } from "../../src/lib/notifications/payment-confirmation";

test("buildPaymentConfirmationEmail includes order, amount and item lines", () => {
  const email = buildPaymentConfirmationEmail({
    to: "client@example.com",
    orderPublicId: "cmd-123",
    amount: 250,
    currency: "MDL",
    paidAt: "2026-03-09T10:15:00.000Z",
    items: [
      {
        name: "Masina de spalat",
        quantity: 1,
        unitPrice: 250,
        lineTotal: 250,
        imageUrl: "/image.png",
      },
    ],
  });

  assert.match(email.subject, /cmd-123/);
  assert.match(email.text, /Comanda: cmd-123/);
  assert.match(email.text, /Masina de spalat/);
  assert.match(email.html, /Comanda cmd-123 a fost achitata/);
  assert.match(email.html, /logo\.png/);
  assert.match(email.html, /image\.png/);
});
