import assert from "node:assert/strict";
import test from "node:test";
import { deriveRefundLifecycleUpdate } from "../../src/features/admin-orders/server/refund-lifecycle";

test("full refunds move active orders into return flow and align delivery status", () => {
  const result = deriveRefundLifecycleUpdate({
    isFullRefund: true,
    currentOrderStatus: "finalizata",
    currentDeliveryStatus: "livrata",
  });

  assert.equal(result.nextOrderStatus, "in_retur");
  assert.equal(result.nextDeliveryStatus, "retur");
  assert.equal(result.resultingOrderStatus, "in_retur");
});

test("partial refunds keep the existing order lifecycle untouched", () => {
  const result = deriveRefundLifecycleUpdate({
    isFullRefund: false,
    currentOrderStatus: "platita",
    currentDeliveryStatus: "pregatire",
  });

  assert.equal(result.nextOrderStatus, null);
  assert.equal(result.nextDeliveryStatus, null);
  assert.equal(result.resultingOrderStatus, "platita");
});

test("cancelled orders stay cancelled on full refunds", () => {
  const result = deriveRefundLifecycleUpdate({
    isFullRefund: true,
    currentOrderStatus: "anulata",
    currentDeliveryStatus: "pregatire",
  });

  assert.equal(result.nextOrderStatus, null);
  assert.equal(result.nextDeliveryStatus, null);
  assert.equal(result.resultingOrderStatus, "anulata");
});
