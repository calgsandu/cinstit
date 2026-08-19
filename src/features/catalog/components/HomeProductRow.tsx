import Link from "next/link";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import ProductCarousel from "./ProductCarousel";
import type { HomeTopProduct } from "./ProductCard";

type HomeProductRowProps = {
  id?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  products: HomeTopProduct[];
  className?: string;
  prioritizeImages?: boolean;
};

export default function HomeProductRow({
  id,
  title,
  href,
  linkLabel,
  products,
  className = "relative overflow-hidden bg-cinstit-secondary py-8 md:py-10",
  prioritizeImages = false,
}: HomeProductRowProps) {
  if (products.length === 0) return null;

  return (
    <section id={id} className={className}>
      <MotionProvider>
        <div className="site-container relative">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4 md:mb-5">
            <Reveal>
              <h2 className="section-title">{title}</h2>
            </Reveal>

            {href && linkLabel ? (
              <Reveal delay={0.08}>
                <Link
                  href={href}
                  className="inline-flex items-center justify-center rounded-full border border-cinstit-brown/15 bg-white px-5 py-2.5 text-sm font-semibold text-cinstit-brown transition hover:bg-white/95"
                >
                  {linkLabel}
                </Link>
              </Reveal>
            ) : null}
          </div>

          <ProductCarousel
            topproducts={products}
            prioritizeFirstImages={prioritizeImages}
          />
        </div>
      </MotionProvider>
    </section>
  );
}
