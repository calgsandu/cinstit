import { getCategoriesPageData } from "@/features/catalog/server";
import { MotionProvider, Reveal } from "@/components/site/MotionPrimitives";
import CategoryCard from "./CategoryCard";

async function Categories() {
  const { categories } = await getCategoriesPageData();
  const activeCategories = categories.filter((category) => category.isActive !== false);
  const featuredCategories = activeCategories.slice(0, 12);

  return (
    <section
      id="categorii"
      className="section-spacing relative overflow-hidden bg-cinstit-secondary"
    >
      <div className="pointer-events-none absolute inset-0 pattern-dots opacity-30" />
      <div className="pointer-events-none absolute right-10 top-10 h-36 w-36 rounded-full bg-cinstit-main/15 blur-3xl" />
      <div className="pointer-events-none absolute -left-20 top-24 h-56 w-56 rounded-full border-[8px] border-cinstit-main/12" />
      <div className="pointer-events-none absolute right-[6%] bottom-20 h-48 w-48 rounded-full border-[8px] border-cinstit-main/12" />
      <div className="pointer-events-none absolute left-[10%] top-[22%] h-3 w-3 rounded-full bg-cinstit-red/50" />
      <div className="pointer-events-none absolute left-[14%] top-[16%] h-2 w-2 rounded-full bg-[#1d6fb8]" />
      <div className="pointer-events-none absolute left-[22%] top-[14%] h-2.5 w-2.5 rounded-full bg-cinstit-red/45" />
      <div className="pointer-events-none absolute left-[74%] top-[26%] h-3 w-3 rounded-full bg-[#1d6fb8]/85" />
      <div className="pointer-events-none absolute right-[13%] top-[20%] h-3 w-3 rounded-full bg-cinstit-red/50" />
      <div className="pointer-events-none absolute right-[18%] top-[30%] h-2.5 w-2.5 rounded-full bg-cinstit-red/50" />
      <div className="pointer-events-none absolute right-[9%] bottom-[18%] h-2.5 w-2.5 rounded-full bg-[#1d6fb8]" />
      <div className="pointer-events-none absolute left-[12%] bottom-[26%] h-3 w-3 rounded-full bg-[#1d6fb8]/80" />
      <div className="pointer-events-none absolute right-[14%] bottom-[24%] h-3 w-3 rounded-full bg-cinstit-red/45" />
      <div className="pointer-events-none absolute left-[20%] bottom-[16%] h-4 w-10 rotate-[28deg] rounded-full bg-cinstit-red/14" />
      <div className="pointer-events-none absolute right-[28%] top-[16%] h-4 w-12 -rotate-[26deg] rounded-full bg-cinstit-red/14" />
      <div className="pointer-events-none absolute left-[30%] bottom-[10%] h-4 w-12 rotate-[32deg] rounded-full bg-[#1d6fb8]/12" />

      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute left-[18%] top-[18%] h-8 w-20 text-cinstit-red/28"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 220 220"
        className="pointer-events-none absolute right-[8%] top-[28%] h-16 w-16 text-[#1d6fb8]/65"
      >
        <path
          d="M26 166c41 0 78-33 78-75 0-24 15-43 44-61"
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M154 42c-14 5-27 18-33 34"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[8%] top-[58%] h-10 w-10 text-cinstit-red/55"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-[24%] bottom-[14%] h-9 w-9 text-[#1d6fb8]/75"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 240 240"
        className="pointer-events-none absolute left-[2%] bottom-[10%] h-24 w-24 text-cinstit-main/22"
      >
        <path
          d="M200 24C110 18 52 84 52 146c0 38-17 59-28 70"
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 180 80"
        className="pointer-events-none absolute right-[24%] top-[12%] h-8 w-20 text-[#1d6fb8]/30"
      >
        <path
          d="M10 52c16-20 34-20 50 0s34 20 50 0 34-20 50 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 160 100"
        className="pointer-events-none absolute left-[8%] top-[44%] h-10 w-16 text-cinstit-main/30"
      >
        <path
          d="M18 82c0-28 20-46 54-54"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute left-[36%] top-[20%] h-9 w-9 text-cinstit-red/58"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 120 120"
        className="pointer-events-none absolute right-[10%] top-[56%] h-8 w-8 text-cinstit-red/45"
      >
        <path
          d="M60 16c-2 18-8 26-20 28 12 2 18 10 20 28 2-18 8-26 20-28-12-2-18-10-20-28Z"
          fill="currentColor"
        />
      </svg>

      <MotionProvider>
        <div className="site-container relative">
        <div className="mb-12 flex flex-col gap-5 md:mb-16 md:flex-row md:items-end md:justify-between">
          <Reveal className="max-w-2xl space-y-4 text-left">
            <p className="section-kicker">Universul de categorii Cinstit</p>
            <h2 className="section-title">Categorii</h2>
            <p className="section-copy">
              De la electronica, electrocasnice si casa & gradina pana la
              constructii, pet shop, fashion, frumusete, hobby, copii, auto si
              produse pentru business, gasesti rapid categoria potrivita.
            </p>
          </Reveal>

          <Reveal delay={0.08} className="inline-flex items-center justify-center rounded-full border border-cinstit-brown/15 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown shadow-[0_14px_30px_-24px_rgba(78,31,0,0.5)]">
            {featuredCategories.length} categorii disponibile
          </Reveal>
        </div>

        <div className="grid gap-x-6 gap-y-9 min-[500px]:grid-cols-2 min-[800px]:grid-cols-3 2xl:grid-cols-4 xl:gap-y-10">
          {featuredCategories.map((category, index) => (
            <CategoryCard
              key={category.slug}
              category={category}
              animationIndex={index}
            />
          ))}
        </div>
        </div>
      </MotionProvider>
    </section>
  );
}

export default Categories;
