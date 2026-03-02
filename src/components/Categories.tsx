import { getCategoriesPageData } from "@/lib/services/categories";
import CategoryCard from "./CategoryCard";

async function Categories() {
  const { categories } = await getCategoriesPageData();
  const activeCategories = categories.filter((category) => category.isActive !== false);

  return (
    <section className="bg-cinstit-secondary py-16 xs:py-20 sm:py-24 px-4 xs:px-6 text-center relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute right-10 top-10 h-36 w-36 rounded-full bg-cinstit-main/15 blur-3xl" />
      </div>
      <h2 className="relative text-5xl sm:text-6xl md:text-7xl font-extrabold text-cinstit-brown mb-16">
        Categorii
      </h2>

      <div className="relative max-w-7xl mx-auto">
        <div className="flex flex-wrap gap-6 justify-center">
          {activeCategories.map((category) => (
            <div
              key={category.slug}
              className="w-full max-w-[360px] sm:max-w-[320px] min-w-[260px] flex-[1_1_260px]"
            >
              <CategoryCard category={category} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Categories;
