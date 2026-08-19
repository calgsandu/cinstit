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

      <div className="relative py-7 sm:py-8">
        <ProductCarousel
          topproducts={visibleProducts}
          title="Produse care ți-ar putea plăcea"
        />
      </div>
    </section>
  );
}
