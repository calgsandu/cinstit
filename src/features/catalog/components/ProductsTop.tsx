import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/lib/db";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import {
  administrareStock,
  imaginiProduse,
  preturi,
  produse,
  varianteProduse,
} from "@/lib/db/schema";
import { ProductCard, type HomeTopProduct } from "@/features/catalog";
import { getWishlistSnapshot } from "@/features/commerce/server";
import Link from "next/link";
import { getExistingEffectiveUserId } from "@/lib/server/user-context";
import ProductCarousel from "./ProductCarousel";

const TOP_PRODUCTS_LIMIT = 8;

const parseNumeric = (value: string | number) => {
  if (typeof value === "number") return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getPriceSnapshot = (
  variantPrices: {
    tip: "standard" | "reducere" | "promo";
    valoare: string | number;
    validDin: string | null;
    validPana: string | null;
    createdAt: string | null;
  }[],
) => {
  const now = Date.now();
  const priority: Record<string, number> = {
    standard: 1,
    reducere: 2,
    promo: 3,
  };

  const activePrices = variantPrices.filter((item) => {
    const start = new Date(item.validDin ?? 0).getTime();
    const end = item.validPana ? new Date(item.validPana).getTime() : Infinity;
    return start <= now && now <= end;
  });

  const sortedActive = activePrices.sort((left, right) => {
    const byPriority = (priority[right.tip] ?? 0) - (priority[left.tip] ?? 0);
    if (byPriority !== 0) return byPriority;
    const byValidFrom =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byValidFrom !== 0) return byValidFrom;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });
  const sortedAllByDate = [...variantPrices].sort((left, right) => {
    const byValidFrom =
      new Date(right.validDin ?? 0).getTime() -
      new Date(left.validDin ?? 0).getTime();
    if (byValidFrom !== 0) return byValidFrom;
    return (
      new Date(right.createdAt ?? right.validDin ?? 0).getTime() -
      new Date(left.createdAt ?? left.validDin ?? 0).getTime()
    );
  });

  const current = sortedActive[0];
  const standard = sortedAllByDate.find((item) => item.tip === "standard");
  const currentValue = current ? parseNumeric(current.valoare) : 0;
  const standardValue = standard ? parseNumeric(standard.valoare) : undefined;
  const isDiscounted = Boolean(current && current.tip !== "standard");

  return {
    price: currentValue,
    oldPrice:
      isDiscounted && typeof standardValue === "number" ? standardValue : undefined,
    isDiscounted,
  };
};

const getTopProducts = async (): Promise<HomeTopProduct[]> => {
  const variantRows = await db
    .select({
      id: varianteProduse.id,
      title: varianteProduse.nume,
      slug: varianteProduse.slug,
      isNew: varianteProduse.esteNou,
    })
    .from(varianteProduse)
    .innerJoin(produse, eq(produse.id, varianteProduse.produsId))
    .where(
      and(
        isNull(varianteProduse.deletedAt),
        isNull(produse.deletedAt),
        varianteProduse.esteActiva,
        varianteProduse.esteTop,
      ),
    )
    .orderBy(desc(varianteProduse.createdAt))
    .limit(TOP_PRODUCTS_LIMIT * 3);

  if (variantRows.length === 0) return [];

  const variantIds = variantRows.map((item) => item.id);
  const [imageRows, priceRows, stockRows] = await Promise.all([
    db
      .select({
        variantId: imaginiProduse.variantaProdusId,
        url: imaginiProduse.url,
      })
      .from(imaginiProduse)
      .where(inArray(imaginiProduse.variantaProdusId, variantIds))
      .orderBy(desc(imaginiProduse.estePrincipala), desc(imaginiProduse.createdAt)),
    db
      .select({
        variantId: preturi.variantaProdusId,
        tip: preturi.tip,
        valoare: preturi.valoare,
        validDin: preturi.validDin,
        validPana: preturi.validPana,
        createdAt: preturi.createdAt,
      })
      .from(preturi)
      .where(inArray(preturi.variantaProdusId, variantIds)),
    db
      .select({
        variantId: administrareStock.variantaProdusId,
        stock: administrareStock.stocActual,
        createdAt: administrareStock.createdAt,
      })
      .from(administrareStock)
      .where(inArray(administrareStock.variantaProdusId, variantIds)),
  ]);

  const imageByVariant = new Map<number, string>();
  imageRows.forEach((item) => {
    if (!imageByVariant.has(item.variantId)) {
      imageByVariant.set(item.variantId, item.url);
    }
  });

  const pricesByVariant = new Map<number, typeof priceRows>();
  priceRows.forEach((item) => {
    const bucket = pricesByVariant.get(item.variantId) ?? [];
    bucket.push(item);
    pricesByVariant.set(item.variantId, bucket);
  });
  const latestStockByVariant = new Map<number, number>();
  stockRows
    .sort(
      (left, right) =>
        new Date(right.createdAt ?? 0).getTime() -
        new Date(left.createdAt ?? 0).getTime(),
    )
    .forEach((item) => {
      if (!latestStockByVariant.has(item.variantId)) {
        latestStockByVariant.set(item.variantId, item.stock);
      }
    });

  return variantRows
    .filter((item) => (latestStockByVariant.get(item.id) ?? 0) > 0)
    .slice(0, TOP_PRODUCTS_LIMIT)
    .map((item) => {
      const priceSnapshot = getPriceSnapshot(pricesByVariant.get(item.id) ?? []);
      return {
        id: String(item.id),
        title: item.title,
        price: priceSnapshot.price,
        oldPrice: priceSnapshot.oldPrice,
        image: imageByVariant.get(item.id) ?? "/logoresized.png",
        isNew: Boolean(item.isNew),
        isDiscounted: priceSnapshot.isDiscounted,
        slug: item.slug,
      };
    });
};

export default async function ProductsTop() {
  const [topproducts, userId] = await Promise.all([
    getTopProducts(),
    getExistingEffectiveUserId(),
  ]);
  const wishlistSnapshot = userId ? await getWishlistSnapshot(userId) : { items: [] };
  const wishlistedVariantIds = new Set(
    wishlistSnapshot.items.map((item) => item.variantId),
  );

  const productsWithWishlist = topproducts.map((product) => ({
    ...product,
    isWishlisted: wishlistedVariantIds.has(Number(product.id)),
  }));

  return (
    <section
      id="produse-top"
      className="section-spacing relative overflow-hidden bg-cinstit-secondary"
    >
      <div className="pointer-events-none absolute inset-0 pattern-dots opacity-40" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white/50 to-transparent" />
      <div className="pointer-events-none absolute -left-20 top-24 h-56 w-56 rounded-full border-[8px] border-cinstit-main/18" />
      <div className="pointer-events-none absolute -right-24 bottom-16 h-64 w-64 rounded-full border-[8px] border-cinstit-main/18" />
      <div className="pointer-events-none absolute left-[10%] top-[20%] h-4 w-24 rounded-full bg-cinstit-red/16" />
      <div className="pointer-events-none absolute right-[18%] top-[14%] h-3 w-3 rounded-full bg-cinstit-red/55" />
      <div className="pointer-events-none absolute right-[13%] top-[18%] h-2 w-2 rounded-full bg-[#1d6fb8]" />
      <div className="pointer-events-none absolute left-[24%] top-[12%] h-2.5 w-2.5 rounded-full bg-cinstit-red/45" />
      <div className="pointer-events-none absolute left-[70%] top-[24%] h-3 w-3 rounded-full bg-[#1d6fb8]/85" />
      <div className="pointer-events-none absolute left-[16%] bottom-[18%] h-3 w-3 rounded-full bg-[#1d6fb8]" />
      <div className="pointer-events-none absolute left-[8%] bottom-[26%] h-3 w-3 rounded-full bg-cinstit-red/45" />
      <div className="pointer-events-none absolute right-[14%] bottom-[24%] h-2.5 w-2.5 rounded-full bg-cinstit-red/50" />
      <div className="pointer-events-none absolute right-[9%] bottom-[20%] h-4 w-10 -rotate-[24deg] rounded-full bg-cinstit-red/16" />
      <div className="pointer-events-none absolute right-[26%] top-[18%] h-4 w-12 rotate-[34deg] rounded-full bg-cinstit-red/14" />
      <div className="pointer-events-none absolute left-[30%] bottom-[10%] h-4 w-12 -rotate-[28deg] rounded-full bg-[#1d6fb8]/12" />

      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute left-[20%] top-[14%] h-8 w-20 text-cinstit-red/35"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="pointer-events-none absolute right-[8%] top-[26%] h-20 w-20 text-[#1d6fb8]/70"
      >
        <path
          d="M26 166c41 0 78-33 78-75 0-24 15-43 44-61"
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M154 42c-14 5-27 18-33 34"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[8%] top-[56%] h-12 w-12 text-cinstit-red/60"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-[22%] bottom-[14%] h-10 w-10 text-[#1d6fb8]/80"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        className="pointer-events-none absolute left-[2%] bottom-[12%] h-28 w-28 text-cinstit-main/28"
      >
        <path
          d="M200 24C110 18 52 84 52 146c0 38-17 59-28 70"
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 180 80"
        className="pointer-events-none absolute right-[28%] top-[12%] h-8 w-20 text-[#1d6fb8]/30"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 160 100"
        className="pointer-events-none absolute left-[10%] top-[48%] h-10 w-16 text-cinstit-main/32"
      >
        <path
          d="M18 82c0-28 20-46 54-54"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[38%] top-[18%] h-9 w-9 text-cinstit-red/58"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-[12%] top-[58%] h-8 w-8 text-cinstit-red/45"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <MotionProvider>
        <div className="site-container relative">
        <div className="mb-10 flex flex-col gap-5 md:mb-14 md:flex-row md:items-end md:justify-between">
          <Reveal className="max-w-2xl space-y-4 text-left">
            <p className="section-kicker">Selectie recomandata de Cinstit</p>
            <h2 className="section-title">Produse top</h2>
            <p className="section-copy">
              Descopera articolele care definesc selectia noastra actuala, de la
              electronica si electrocasnice pana la casa, gradina, auto, sport
              si produse utile pentru ritmul de zi cu zi.
            </p>
          </Reveal>

          <Reveal delay={0.08}>
            <Link
              href="/produse-top"
              className="inline-flex w-full items-center justify-center rounded-full border border-cinstit-brown/15 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown shadow-[0_14px_30px_-24px_rgba(78,31,0,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-[0_22px_40px_-22px_rgba(78,31,0,0.42)] md:w-auto"
            >
              Vezi toate produsele top
            </Link>
          </Reveal>
        </div>

        <div className="hidden gap-6 min-[500px]:grid min-[500px]:grid-cols-2 min-[800px]:grid-cols-3 2xl:grid-cols-4">
          {productsWithWishlist.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              priority={index < 4}
              animationIndex={index}
            />
          ))}
        </div>

        <div className="min-[500px]:hidden">
          <ProductCarousel topproducts={productsWithWishlist} />
        </div>
        </div>
      </MotionProvider>
    </section>
  );
}
