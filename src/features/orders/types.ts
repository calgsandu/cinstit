export type OrderStatus =
  | "in_asteptare"
  | "platita"
  | "in_livrare"
  | "finalizata"
  | "anulata"
  | "in_retur";

export type PaymentStatus =
  | "initiata"
  | "in_asteptare"
  | "procesare"
  | "autorizata"
  | "reusita"
  | "esuat"
  | "expirata"
  | "rambursata"
  | "suspecta";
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
  provider?: string | null;
  providerPayId?: string | null;
  metoda?: string | null;
  status?: PaymentStatus | null;
  valoare?: string | null;
  refundAmount?: string | null;
  refundedAt?: string | null;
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
export type DateFilter = "all" | "today" | "week" | "month";
