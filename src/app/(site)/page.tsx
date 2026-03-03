import Categories from "@/components/Categories";
import Hero from "@/components/Hero";
import Newsletter from "@/components/Newsletter";
import ProductsTop from "@/components/ProductsTop";

export default async function Home() {
  return (
    <main className="overflow-hidden">
      <Hero />
      <ProductsTop />
      <Categories />
      <Newsletter />
    </main>
  );
}
