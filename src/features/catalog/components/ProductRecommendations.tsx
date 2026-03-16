"use client";

import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import ProductCard, {
  type HomeTopProduct,
} from "@/features/catalog/components/ProductCard";

type ProductRecommendationsProps = {
  products: HomeTopProduct[];
};

export default function ProductRecommendations({
  products,
}: ProductRecommendationsProps) {
  if (products.length === 0) return null;

  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 pattern-dots opacity-35" />
      <div className="pointer-events-none absolute left-[5%] top-10 h-16 w-16 rounded-full border-[7px] border-cinstit-main/18" />
      <div className="pointer-events-none absolute right-[8%] top-14 h-3 w-14 rounded-full bg-cinstit-red/20" />
      <div className="pointer-events-none absolute right-[12%] bottom-10 h-4 w-4 rounded-full bg-cinstit-blue/24" />
      <div className="pointer-events-none absolute left-[22%] bottom-8 h-3 w-12 rounded-full bg-cinstit-main/28" />

      <MotionProvider>
        <div className="relative rounded-[1.75rem] border border-cinstit-brown/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.32),rgba(255,255,255,0.12))] px-5 py-7 sm:px-7 sm:py-8">
          <Reveal className="mb-7 max-w-2xl space-y-4 text-left">
            <p className="section-kicker text-cinstit-browndeschis/80">
              Din aceeași categorie
            </p>
            <h2 className="section-title">Produse care ți-ar putea plăcea</h2>
            <p className="section-copy">
              O selecție apropiată de produsul pe care îl vezi acum, aleasă din
              aceeași categorie pentru a compara mai ușor opțiunile relevante.
            </p>
          </Reveal>

          <div className="grid gap-6 min-[500px]:grid-cols-2 min-[800px]:grid-cols-3 2xl:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard
                key={product.id}
                product={product}
                priority={index < 4}
                animationIndex={index}
              />
            ))}
          </div>
        </div>
      </MotionProvider>
    </section>
  );
}
