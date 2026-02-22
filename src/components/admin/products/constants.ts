import type { StockEntry, TipPret } from "@/components/admin/products/types";

export const tipPretLabels: Record<TipPret, string> = {
  standard: "Pret standard",
  reducere: "Reducere",
  promo: "Promotie",
};

export const motivLabels: Record<StockEntry["motiv"], string> = {
  manual: "Ajustare manuala",
  comanda: "Comanda",
  retur: "Retur",
  import: "Import",
};
