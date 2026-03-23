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
  | "anulata"
  | "esuat"
  | "expirata"
  | "rambursata"
  | "partial_rambursata"
  | "suspecta";

export type DeliveryStatus = "pregatire" | "expediata" | "livrata" | "retur";
