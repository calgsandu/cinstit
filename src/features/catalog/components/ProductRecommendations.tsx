import type { HomeTopProduct } from "@/features/catalog/components/ProductCard";
import SectionConfetti from "@/components/site/SectionConfetti";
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
    <section className="relative overflow-hidden">
      <SectionConfetti />

      <div className="relative py-7 sm:py-8">
        <ProductCarousel
          topproducts={visibleProducts}
          title="Produse care ți-ar putea plăcea"
        />
      </div>
    </section>
  );
}
