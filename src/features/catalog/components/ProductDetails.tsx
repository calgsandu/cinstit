import type { ReactNode } from "react";
import { RefreshCw, Truck } from "lucide-react";
import type { ProductView } from "@/features/catalog/product-types";
import ProductPurchaseActions from "@/features/catalog/components/ProductPurchaseActions";

interface ProductDetailsProps {
  product: ProductView;
  children?: ReactNode;
}

export default function ProductDetails({
  product,
  children,
}: ProductDetailsProps) {
  const oldPriceNumber = product.oldPrice ? Number(product.oldPrice) : null;
  const priceNumber = Number(product.price);
  const discountPct =
    oldPriceNumber && oldPriceNumber > priceNumber
      ? Math.round(((oldPriceNumber - priceNumber) / oldPriceNumber) * 100)
      : null;

  return (
    <section className="flex flex-col gap-6 text-left md:gap-5 lg:gap-7 xl:gap-8">
      <div className="space-y-3 md:space-y-2.5 lg:space-y-3.5 xl:space-y-4">
        <h1 className="text-[clamp(1.95rem,2.8vw,3rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-cinstit-brown [text-wrap:balance] md:text-[clamp(2rem,4vw,2.7rem)] lg:text-[clamp(2.2rem,3.2vw,3.2rem)] xl:text-[clamp(1.95rem,2.8vw,3rem)]">
          {product.title}
        </h1>

        {product.description && (
          <p className="max-w-[58ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg md:text-[0.98rem] md:leading-6 lg:text-[1.02rem] lg:leading-7 xl:text-lg">
            {product.description}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:gap-2.5 lg:gap-2.5 xl:gap-3">
        <div className="flex items-start gap-3 rounded-2xl border border-cinstit-brown/8 bg-white/40 px-3 py-3 sm:px-4 md:px-3 md:py-2.5 lg:px-3.5 lg:py-3 xl:px-4 xl:py-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cinstit-main/30">
            <Truck className="h-4 w-4 text-cinstit-brown" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/80 sm:text-xs sm:tracking-[0.18em]">
              Livrare
            </p>
            <p className="mt-1.5 text-sm font-semibold text-cinstit-brown sm:text-base md:text-[0.95rem] lg:text-[0.95rem] xl:text-base">
              Rapida si sigura
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-cinstit-brown/8 bg-white/40 px-3 py-3 sm:px-4 md:px-3 md:py-2.5 lg:px-3.5 lg:py-3 xl:px-4 xl:py-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cinstit-main/30">
            <RefreshCw className="h-4 w-4 text-cinstit-brown" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/80 sm:text-xs sm:tracking-[0.18em]">
              Returnare
            </p>
            <p className="mt-1.5 text-sm font-semibold text-cinstit-brown sm:text-base md:text-[0.95rem] lg:text-[0.95rem] xl:text-base">
              14 zile termen legal
            </p>
          </div>
        </div>
      </div>

      {children}

      <div className="space-y-3 pt-1 md:space-y-2.5 lg:space-y-2.5 xl:pt-2 xl:space-y-3">
        {(product.isDiscounted && product.oldPrice) || discountPct ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {product.isDiscounted && product.oldPrice && (
              <p className="text-base leading-none text-cinstit-browndeschis/65 line-through sm:text-lg">
                {product.oldPrice} LEI
              </p>
            )}
            {discountPct ? (
              <span className="text-sm font-semibold text-cinstit-red">
                -{discountPct}% reducere
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="inline-flex flex-col">
          <p
            className={`text-5xl font-bold leading-[0.92] tracking-[-0.055em] sm:text-6xl md:text-[3.35rem] lg:text-[3.7rem] xl:text-[4.25rem] ${
              product.isDiscounted ? "text-cinstit-red" : "text-cinstit-brown"
            }`}
          >
            {product.price} LEI
          </p>
          <span className="mt-4 h-2 w-32 rounded-full bg-cinstit-main/80" />
        </div>
      </div>

      <div className="pt-1 md:pt-0.5 lg:pt-0.5 xl:pt-1">
        <ProductPurchaseActions
          variantId={product.variantId}
          title={product.title}
          price={priceNumber}
          inStock={product.inStock}
          isWishlisted={product.isWishlisted}
        />
      </div>
    </section>
  );
}
