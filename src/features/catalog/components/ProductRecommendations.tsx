import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import type { HomeTopProduct } from "@/features/catalog/components/ProductCard";
import ProductCarousel from "@/features/catalog/components/ProductCarousel";

type ProductRecommendationsProps = {
  products: HomeTopProduct[];
};

export default function ProductRecommendations({
  products,
}: ProductRecommendationsProps) {
  const visibleProducts = products.slice(0, 8);

  if (visibleProducts.length === 0) return null;

  return (
    <section className="relative overflow-visible">
      <div className="pointer-events-none absolute left-[5%] top-10 h-16 w-16 rounded-full border-[7px] border-cinstit-main/18" />
      <div className="pointer-events-none absolute right-[8%] top-14 h-3 w-14 rounded-full bg-cinstit-red/20" />
      <div className="pointer-events-none absolute right-[12%] bottom-10 h-4 w-4 rounded-full bg-cinstit-blue/24" />
      <div className="pointer-events-none absolute left-[22%] bottom-8 h-3 w-12 rounded-full bg-cinstit-main/28" />

      <MotionProvider>
        <div className="relative py-7 sm:py-8">
          <Reveal className="mb-10 w-full max-w-none space-y-4 text-left md:mb-12">
            <h2 className="section-title max-w-none text-wrap-normal">
              Produse care ți-ar putea plăcea
            </h2>
          </Reveal>

          <Reveal delay={0.08}>
            <ProductCarousel topproducts={visibleProducts} />
          </Reveal>
        </div>
      </MotionProvider>
    </section>
  );
}
