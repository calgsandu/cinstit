import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { imaginiProduse, itemeComanda } from "@/lib/db/schema";
import { isAllowedMaibPayUrl } from "@/lib/payments/maib";

export type CheckoutOrderLine = {
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  imageUrl: string | null;
};

export const parseNumeric = (value: string | number | null | undefined) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const normalizeNullable = (value?: unknown) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed ? trimmed : null;
};

export const sanitizeStoredMaibPayUrl = (value?: string | null) => {
  const normalized = normalizeNullable(value);
  if (!normalized) {
    return null;
  }

  return isAllowedMaibPayUrl({ payUrl: normalized }) ? normalized : null;
};

export const loadOrderLines = async (
  orderId: number,
): Promise<CheckoutOrderLine[]> => {
  const rows = await db
    .select({
      id: itemeComanda.id,
      name: itemeComanda.numeProdusSnapshot,
      quantity: itemeComanda.cantitate,
      unitPrice: itemeComanda.pretUnitar,
      imageUrl: imaginiProduse.url,
    })
    .from(itemeComanda)
    .leftJoin(
      imaginiProduse,
      eq(imaginiProduse.variantaProdusId, itemeComanda.variantaProdusId),
    )
    .where(eq(itemeComanda.comandaId, orderId))
    .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt));

  const seenOrderItems = new Set<number>();
  return rows
    .map((row) => {
      if (seenOrderItems.has(row.id)) {
        return null;
      }

      seenOrderItems.add(row.id);
      const unitPrice = parseNumeric(row.unitPrice);
      const quantity = Number(row.quantity);

      return {
        name: row.name,
        quantity,
        unitPrice,
        lineTotal: unitPrice * quantity,
        imageUrl: row.imageUrl,
      };
    })
    .filter((row): row is CheckoutOrderLine => row !== null);
};
