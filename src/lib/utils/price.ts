/**
 * Shared price utilities used across product, category, and search contexts.
 */

export type PriceEntry = {
  tip: "standard" | "reducere" | "promo";
  valoare: string | number;
  validDin: string | null;
  validPana?: string | null;
  createdAt?: string | null;
};

const parseNumeric = (value: string | number): number => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Resolves the current effective price for a product variant given its price entries.
 * Priority order: promo > reducere > standard.
 * Returns the current price and, when discounted, the original standard price.
 */
export const getPriceSnapshot = (
  prices: PriceEntry[],
): { price: number; oldPrice: number | undefined; isDiscounted: boolean } => {
  const now = Date.now();
  const priority: Record<string, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  const activePrices = prices.filter((item) => {
    const start = new Date(item.validDin ?? 0).getTime();
    const end = item.validPana ? new Date(item.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  const sortedActive = [...activePrices].sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byStart =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const sortedAllByDate = [...prices].sort((left, right) => {
    const byStart =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byStart !== 0) return byStart;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const current = sortedActive[0];
  const standard = sortedAllByDate.find((item) => item.tip === "standard");
  const price = current ? parseNumeric(current.valoare) : 0;
  const standardPrice = standard ? parseNumeric(standard.valoare) : undefined;
  const isDiscounted = Boolean(current && current.tip !== "standard");

  return {
    price,
    oldPrice: isDiscounted && typeof standardPrice === "number" ? standardPrice : undefined,
    isDiscounted,
  };
};
