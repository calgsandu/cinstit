import Categories from "@/components/Categories";
import Hero from "@/components/Hero";
import ProductsTop from "@/components/ProductsTop";
export default async function Home() {
  return (
    <>
      <Hero />
      <ProductsTop />
      <Categories />
    </>
  );
}
