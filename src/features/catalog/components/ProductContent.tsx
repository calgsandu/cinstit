import Link from "next/link";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import type { ProductView } from "@/features/catalog/product-types";
import ProductDetails from "@/features/catalog/components/ProductDetails";
import ProductImageGallery from "@/features/catalog/components/ProductImageGallery";
import ProductSpecifications from "@/features/catalog/components/ProductSpecifications";

type Props = {
  product: ProductView;
};

const HEX_COLOR_NAME_MAP: Record<string, string> = {
  "#000000": "Negru",
  "#FFFFFF": "Alb",
  "#808080": "Gri",
  "#C0C0C0": "Argintiu",
  "#FF0000": "Roșu",
  "#800000": "Vișiniu",
  "#00FF00": "Verde",
  "#008000": "Verde închis",
  "#0000FF": "Albastru",
  "#000080": "Bleumarin",
  "#FFFF00": "Galben",
  "#FFA500": "Portocaliu",
  "#A52A2A": "Maro",
  "#800080": "Mov",
  "#FFC0CB": "Roz",
  "#D3D3D3": "Gri deschis",
};

const HEX_PATTERN = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const getDisplayColorLabel = (label: string, hex: string) => {
  const trimmed = label.trim();
  if (trimmed && !HEX_PATTERN.test(trimmed)) return trimmed;
  return HEX_COLOR_NAME_MAP[hex.toUpperCase()] ?? "Culoare";
};

const getSelectorLabel = (
  attributeName: string,
  option: { label: string; value: string; hex?: string },
) => {
  if (option.hex) {
    return getDisplayColorLabel(option.label || option.value, option.hex);
  }
  return option.label || option.value || attributeName;
};

export default function ProductContent({ product }: Props) {
  return (
    <MotionProvider>
      <div className="space-y-14 md:space-y-18 xl:space-y-24">
      <section className="grid grid-cols-1 items-start gap-7 md:gap-8 lg:grid-cols-[minmax(0,44%)_minmax(0,56%)] lg:gap-8 xl:grid-cols-[minmax(0,46%)_minmax(0,54%)] xl:gap-14">
        <ProductImageGallery
          title={product.title}
          image={product.image}
          images={product.images}
          variantId={product.variantId}
          isWishlisted={product.isWishlisted}
        />

        <Reveal delay={0.08} className="relative">
          <div className="pointer-events-none absolute -left-1 top-3 h-3 w-14 rounded-full bg-cinstit-red/18 md:hidden" />
          <div className="pointer-events-none absolute right-2 top-0 h-4 w-4 rounded-full bg-cinstit-blue/24 md:hidden" />
          <svg
            aria-hidden="true"
            viewBox="0 0 120 120"
            className="pointer-events-none absolute right-10 top-8 h-8 w-8 text-cinstit-main/55 md:hidden"
          >
            <path
              d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
              fill="currentColor"
            />
          </svg>
          <ProductDetails product={product}>
            {product.variantSelectors.length > 0 && (
              <div className="space-y-5">
                {product.variantSelectors.map((group) => (
                  <div key={group.attributeSlug} className="space-y-3">
                    <p className="text-xs font-semibold text-cinstit-browndeschis/80">
                      {group.attributeName}
                    </p>
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                      {group.options.map((option) =>
                        option.hex ? (
                          <Link
                            key={`${group.attributeSlug}-${option.variantSlug}-${option.value}`}
                            href={`/product/${option.variantSlug}`}
                            className={`inline-flex min-h-[3rem] items-center gap-2.5 rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/40 sm:text-base ${
                              option.isCurrent
                                ? "border-cinstit-brown bg-cinstit-highlight/35 text-cinstit-brown"
                                : "border-cinstit-brown/15 bg-white/60 text-cinstit-brown hover:border-cinstit-brown/35 hover:bg-white"
                            }`}
                            aria-label={`Alege ${group.attributeName.toLowerCase()} ${getSelectorLabel(group.attributeName, option)}`}
                            title={getSelectorLabel(group.attributeName, option)}
                          >
                            <span
                              className="h-6 w-6 rounded-full border border-cinstit-browndeschis/20"
                              style={{ backgroundColor: option.hex }}
                            />
                            <span>{getSelectorLabel(group.attributeName, option)}</span>
                          </Link>
                        ) : (
                          <Link
                            key={`${group.attributeSlug}-${option.variantSlug}-${option.value}`}
                            href={`/product/${option.variantSlug}`}
                            className={`inline-flex min-h-[3rem] items-center rounded-full border px-4 py-2 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/40 sm:text-base ${
                              option.isCurrent
                                ? "border-cinstit-brown bg-cinstit-highlight/35 text-cinstit-brown"
                                : "border-cinstit-brown/15 bg-white/60 text-cinstit-brown hover:border-cinstit-brown/35 hover:bg-white"
                            }`}
                            aria-label={`Alege ${group.attributeName.toLowerCase()} ${getSelectorLabel(group.attributeName, option)}`}
                            title={getSelectorLabel(group.attributeName, option)}
                          >
                            {getSelectorLabel(group.attributeName, option)}
                          </Link>
                        ),
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ProductDetails>
        </Reveal>
      </section>

      {/* Its own box, printed whole: clamping it here only bought a read-more
          toggle whose every click shoved the rest of the page down. */}
      {product.description && (
        <Reveal delay={0.1}>
          <div className="relative overflow-hidden rounded-[1.75rem] border border-cinstit-brown/10 bg-[#fffaf0] px-5 py-6 sm:px-7 sm:py-7">
            <div className="pointer-events-none absolute right-5 top-6 h-3 w-14 rounded-full bg-cinstit-main/35" />
            <h2 className="section-title relative">Descriere</h2>
            <p className="relative mt-5 max-w-[70ch] whitespace-pre-line text-[0.95rem] leading-7 text-cinstit-browndeschis/88 sm:text-base">
              {product.description}
            </p>
          </div>
        </Reveal>
      )}

      <Reveal delay={0.12} className="relative">
        <div className="pointer-events-none absolute -top-2 left-[8%] h-3 w-12 rounded-full bg-cinstit-main/36" />
        <div className="pointer-events-none absolute top-4 right-[6%] h-4 w-4 rounded-full bg-cinstit-blue/24" />
        <ProductSpecifications
          specifications={product.specifications}
          className="w-full"
        />
      </Reveal>
      </div>
    </MotionProvider>
  );
}
