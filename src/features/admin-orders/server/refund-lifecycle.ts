import type { DeliveryStatus, OrderStatus } from "@/features/orders";

type RefundLifecycleInput = {
  isFullRefund: boolean;
  currentOrderStatus: OrderStatus;
  currentDeliveryStatus?: DeliveryStatus | null;
};

type RefundLifecycleResult = {
  nextOrderStatus: OrderStatus | null;
  nextDeliveryStatus: DeliveryStatus | null;
  resultingOrderStatus: OrderStatus;
};

export const deriveRefundLifecycleUpdate = ({
  isFullRefund,
  currentOrderStatus,
  currentDeliveryStatus,
}: RefundLifecycleInput): RefundLifecycleResult => {
  if (!isFullRefund) {
    return {
      nextOrderStatus: null,
      nextDeliveryStatus: null,
      resultingOrderStatus: currentOrderStatus,
    };
  }

  const resultingOrderStatus =
    currentOrderStatus === "anulata" ? "anulata" : "in_retur";

  return {
    nextOrderStatus:
      resultingOrderStatus !== currentOrderStatus ? resultingOrderStatus : null,
    nextDeliveryStatus:
      resultingOrderStatus === "in_retur" &&
      currentDeliveryStatus &&
      currentDeliveryStatus !== "retur"
        ? "retur"
        : null,
    resultingOrderStatus,
  };
};
