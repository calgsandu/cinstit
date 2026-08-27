import { getCategoriesNavData } from "@/features/catalog/server";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import CategoryCard from "./CategoryCard";
import OpenCategoriesSidebarButton from "./OpenCategoriesSidebarButton";

async function Categories() {
  const { categories } = await getCategoriesNavData();
  const activeCategories = categories.filter((category) => category.isActive !== false);
  const featuredCategories = activeCategories.slice(0, 10);

  return (
    <section
      id="categorii"
      className="relative overflow-hidden bg-cinstit-secondary py-12 md:py-16"
    >
      <div className="pointer-events-none absolute -left-20 top-24 h-56 w-56 rounded-full border-[8px] border-cinstit-main/12" />
      <div className="pointer-events-none absolute right-[6%] bottom-20 h-48 w-48 rounded-full border-[8px] border-cinstit-main/12" />

      <MotionProvider>
        <div className="site-container relative">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
          <Reveal>
            <h2 className="section-title">Categorii</h2>
          </Reveal>

          <Reveal delay={0.08}>
            <OpenCategoriesSidebarButton />
          </Reveal>
        </div>

        <div className="grid grid-cols-2 gap-2.5 [&>*:nth-child(9)]:hidden [&>*:nth-child(10)]:hidden sm:grid-cols-3 sm:gap-4 sm:[&>*:nth-child(9)]:block md:grid-cols-4 md:gap-5 md:[&>*:nth-child(9)]:hidden xl:grid-cols-5 xl:[&>*:nth-child(9)]:block xl:[&>*:nth-child(10)]:block">
          {featuredCategories.map((category) => (
            <CategoryCard key={category.slug} category={category} />
          ))}
        </div>
        </div>
      </MotionProvider>
    </section>
  );
}

export default Categories;
