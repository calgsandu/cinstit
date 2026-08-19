import SectionConfetti from "@/components/site/SectionConfetti";
import ProductCarousel from "./ProductCarousel";
import type { HomeTopProduct } from "./ProductCard";

type HomeProductRowProps = {
  id?: string;
  title: string;
  href?: string;
  products: HomeTopProduct[];
  className?: string;
  prioritizeImages?: boolean;
  flipDecor?: boolean;
};

export default function HomeProductRow({
  id,
  title,
  href,
  products,
  className = "relative overflow-hidden bg-cinstit-secondary py-6 md:py-8",
  prioritizeImages = false,
  flipDecor = false,
}: HomeProductRowProps) {
  if (products.length === 0) return null;

  return (
    <section id={id} className={className}>
      <SectionConfetti flip={flipDecor} />
      <div className="site-container relative">
        <ProductCarousel
          topproducts={products}
          title={title}
          titleHref={href}
          prioritizeFirstImages={prioritizeImages}
        />
      </div>
    </section>
  );
}
