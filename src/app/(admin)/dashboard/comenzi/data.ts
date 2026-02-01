export type OrderStatus =
  | "in_asteptare"
  | "platita"
  | "in_livrare"
  | "finalizata"
  | "anulata"
  | "in_retur";

export type PaymentStatus = "initiata" | "reusita" | "esuat";
export type DeliveryStatus = "pregatire" | "expediata" | "livrata" | "retur";

export type OrderItem = {
  id: number;
  variantaProdusId: number;
  cantitate: number;
  pretUnitar: string;
  numeProdusSnapshot: string;
  skuProdusSnapshot: string;
  produs?: {
    id: number;
    slug: string;
    nume: string;
  };
  varianta?: {
    id: number;
    slug: string;
    sku?: string | null;
    imagine?: string | null;
  };
};

export type OrderAddress = {
  id: number;
  strada: string;
  oras: string;
  regiune?: string | null;
  codPostal?: string | null;
  tara?: string | null;
};

export type OrderPayment = {
  id: number;
  metoda?: string | null;
  status?: PaymentStatus | null;
  valoare?: string | null;
  createdAt: string;
  raspunsRaw?: string | null;
};

export type OrderDelivery = {
  id: number;
  metoda?: string | null;
  curier?: string | null;
  telefon?: string | null;
  trackingCode?: string | null;
  cost?: string | null;
  status?: DeliveryStatus | null;
};

export type AdminOrder = {
  id: number;
  userId?: string | null;
  emailVizitator?: string | null;
  telefon?: string | null;
  esteGuest: boolean;
  subtotal?: string | null;
  taxa?: string | null;
  discount?: string | null;
  total?: string | null;
  status: OrderStatus;
  createdAt: string;
  items: OrderItem[];
  adresa?: OrderAddress | null;
  plati: OrderPayment[];
  livrare?: OrderDelivery | null;
};

export type StatusFilter = "all" | OrderStatus;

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

export const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("ro-RO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatMoney = (value?: string | null, currency = "MDL") => {
  if (!value) return "-";
  const numeric = Number(value);
  if (Number.isNaN(numeric)) return `${value} ${currency}`;
  return new Intl.NumberFormat("ro-RO", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
};
