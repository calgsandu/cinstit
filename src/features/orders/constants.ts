import type { DeliveryStatus, OrderStatus, PaymentStatus } from "./types";

export const orderStatusMap: Record<
  OrderStatus,
  { label: string; color: string }
> = {
  in_asteptare: { label: "In asteptare", color: "bg-amber-50 text-amber-900" },
  platita: { label: "Platita", color: "bg-green-50 text-green-800" },
  in_livrare: { label: "In livrare", color: "bg-blue-50 text-blue-800" },
  finalizata: { label: "Finalizata", color: "bg-emerald-50 text-emerald-800" },
  anulata: { label: "Anulata", color: "bg-red-50 text-red-800" },
  in_retur: { label: "In retur", color: "bg-purple-50 text-purple-800" },
};

export const paymentStatusMap: Record<
  PaymentStatus,
  { label: string; color: string }
> = {
  initiata: { label: "Initiata", color: "bg-amber-50 text-amber-900" },
  reusita: { label: "Reusita", color: "bg-green-50 text-green-800" },
  esuat: { label: "Esuat", color: "bg-red-50 text-red-800" },
};

export const deliveryStatusMap: Record<
  DeliveryStatus,
  { label: string; color: string }
> = {
  pregatire: { label: "Pregatire", color: "bg-amber-50 text-amber-900" },
  expediata: { label: "Expediata", color: "bg-blue-50 text-blue-800" },
  livrata: { label: "Livrata", color: "bg-green-50 text-green-800" },
  retur: { label: "Retur", color: "bg-purple-50 text-purple-800" },
};
