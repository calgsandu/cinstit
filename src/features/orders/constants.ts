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
  in_asteptare: { label: "In asteptare", color: "bg-yellow-50 text-yellow-900" },
  procesare: { label: "Procesare", color: "bg-sky-50 text-sky-900" },
  autorizata: { label: "Autorizata", color: "bg-indigo-50 text-indigo-900" },
  reusita: { label: "Reusita", color: "bg-green-50 text-green-800" },
  anulata: { label: "Anulata", color: "bg-slate-100 text-slate-900" },
  esuat: { label: "Esuat", color: "bg-red-50 text-red-800" },
  expirata: { label: "Expirata", color: "bg-orange-50 text-orange-900" },
  rambursata: { label: "Rambursata", color: "bg-emerald-50 text-emerald-900" },
  partial_rambursata: { label: "Partial rambursata", color: "bg-teal-50 text-teal-900" },
  suspecta: { label: "Suspecta", color: "bg-amber-100 text-amber-950" },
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
