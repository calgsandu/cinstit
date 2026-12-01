import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, RefreshCw, Truck } from "lucide-react";
import type { ProductView } from "@/features/catalog/product-types";
import ProductPurchaseActions from "@/features/catalog/components/ProductPurchaseActions";
import { formatPrice } from "@/lib/utils";

interface ProductDetailsProps {
  product: ProductView;
  breadcrumb?: Array<{ label: string; href?: string }>;
  children?: ReactNode;
}

export default function ProductDetails({
  product,
  breadcrumb,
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
      {/* Titlul, pretul si CTA-ul vin primele: cine intra din Google pe produs
          trebuie sa vada cat costa fara sa deruleze. Pilulele Livrare/Returnare
          au coborat sub buton — sunt reasigurare, nu criteriu de decizie. */}
      <div className="space-y-3">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-[0.82rem] font-semibold text-cinstit-browndeschis/82 sm:gap-2 sm:text-sm"
          >
            {breadcrumb.map((item, index) => (
              <span key={`${item.label}-${index}`} className="contents">
                {item.href ? (
                  <Link
                    href={item.href}
                    className="transition-colors hover:text-cinstit-brown"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="line-clamp-1 text-cinstit-brown/70">{item.label}</span>
                )}
                {index < breadcrumb.length - 1 ? (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-cinstit-brown/45" />
                ) : null}
              </span>
            ))}
          </nav>
        )}

        <h1 className="text-[clamp(1.5rem,2.1vw,2.3rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-cinstit-brown [text-wrap:balance]">
          {product.title}
        </h1>
      </div>

      <div className="space-y-3 md:space-y-2.5 lg:space-y-2.5 xl:space-y-3">
        {(product.isDiscounted && product.oldPrice) || discountPct ? (
          <div className="flex flex-wrap items-center gap-2.5">
            {product.isDiscounted && product.oldPrice && (
              <p className="text-base leading-none text-cinstit-browndeschis/65 line-through sm:text-lg">
                {formatPrice(product.oldPrice)} lei
              </p>
            )}
            {discountPct ? (
              <span className="text-sm font-semibold text-cinstit-red">
                -{discountPct}% reducere
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Sublinierea galbena se intinde cat pretul: w-full intr-un inline-flex
            se masoara dupa cel mai lat copil, spre deosebire de w-32 fix. */}
        <div className="inline-flex flex-col">
          <p
            className={`text-5xl font-bold leading-[0.92] tracking-[-0.055em] sm:text-6xl md:text-[3.15rem] lg:text-[3.7rem] xl:text-[4.25rem] ${
              !product.inStock
                ? "text-cinstit-browndeschis/45"
                : product.isDiscounted
                  ? "text-cinstit-red"
                  : "text-cinstit-brown"
            }`}
          >
            {formatPrice(product.price)} lei
          </p>
          <span
            className={`mt-3 h-2 w-full rounded-full ${product.inStock ? "bg-cinstit-main/80" : "bg-cinstit-brown/10"}`}
          />
        </div>
      </div>

      {children}

      <div>
        <ProductPurchaseActions
          variantId={product.variantId}
          title={product.title}
          price={priceNumber}
          image={product.image}
          inStock={product.inStock}
          stockCount={product.stockCount}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 sm:gap-3 md:gap-2.5 lg:gap-2.5 xl:gap-3">
        <div className="flex items-center gap-2 rounded-xl border border-cinstit-brown/8 bg-white/40 px-2.5 py-2 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-3 md:px-3 md:py-2.5 lg:px-3.5 lg:py-3 xl:px-4 xl:py-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cinstit-main/30 sm:h-8 sm:w-8">
            <Truck className="h-3.5 w-3.5 text-cinstit-brown sm:h-4 sm:w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-cinstit-browndeschis/90 sm:text-sm md:text-xs">
              Livrare
            </p>
            <p className="mt-0.5 text-xs font-semibold text-cinstit-brown sm:mt-1.5 sm:text-sm md:text-[0.92rem] lg:text-[0.95rem] xl:text-base">
              Rapidă și sigură
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-cinstit-brown/8 bg-white/40 px-2.5 py-2 sm:gap-3 sm:rounded-2xl sm:px-4 sm:py-3 md:px-3 md:py-2.5 lg:px-3.5 lg:py-3 xl:px-4 xl:py-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cinstit-main/30 sm:h-8 sm:w-8">
            <RefreshCw className="h-3.5 w-3.5 text-cinstit-brown sm:h-4 sm:w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-cinstit-browndeschis/90 sm:text-sm md:text-xs">
              Returnare
            </p>
            <p className="mt-0.5 text-xs font-semibold text-cinstit-brown sm:mt-1.5 sm:text-sm md:text-[0.92rem] lg:text-[0.95rem] xl:text-base">
              14 zile termen legal
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
