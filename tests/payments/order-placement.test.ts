import assert from "node:assert/strict";
import test from "node:test";
import {
  buildOrderPlacedAdminEmail,
  buildOrderPlacedCustomerEmail,
} from "../../src/lib/notifications/order-placement";

const freeOrder = {
  to: "client@example.com",
  orderPublicId: "cmd-free",
  amount: 0,
  currency: "MDL",
  createdAt: "2026-06-14T10:15:00.000Z",
  items: [
    {
      name: "Cadou",
      quantity: 1,
      unitPrice: 100,
      lineTotal: 100,
    },
  ],
};

test("free order placement emails do not claim payment is due at delivery", () => {
  const customerEmail = buildOrderPlacedCustomerEmail(freeOrder);
  const adminEmail = buildOrderPlacedAdminEmail(freeOrder);

  assert.match(customerEmail.text, /comandă gratuită/i);
  assert.doesNotMatch(customerEmail.text, /Metoda de plata: la livrare/i);
  assert.doesNotMatch(customerEmail.html, /Plata va fi efectuată la livrare/i);

  assert.match(adminEmail.subject, /gratuită/i);
  assert.match(adminEmail.text, /comandă gratuită/i);
  assert.doesNotMatch(adminEmail.html, /plata la livrare/i);
});
