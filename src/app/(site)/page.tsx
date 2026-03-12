import { Categories, Hero, Newsletter, ProductsTop } from "@/features/store";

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
