function SectionHeaderSkeleton() {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div className="h-10 w-48 rounded-full bg-white/80 md:h-12 md:w-64" />
      <div className="h-10 w-32 rounded-full bg-white/70" />
    </div>
  );
}

export function ProductsTopSectionFallback() {
  return (
    <section className="relative overflow-hidden bg-cinstit-secondary py-12 md:py-16">
      <div className="site-container relative">
        <SectionHeaderSkeleton />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-[1.25rem] border border-cinstit-brown/7 bg-white px-3 pb-4 pt-3 sm:rounded-[1.5rem] sm:px-5 sm:pb-5 sm:pt-4"
            >
              <div className="mb-3 min-h-[136px] rounded-[1rem] bg-cinstit-secondary/85 sm:mb-4 sm:min-h-[232px]" />
              <div className="space-y-2">
                <div className="h-5 w-full rounded-full bg-cinstit-secondary/85" />
                <div className="h-5 w-3/4 rounded-full bg-cinstit-secondary/65" />
                <div className="h-8 w-24 rounded-full bg-cinstit-secondary/90" />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <div className="h-11 flex-1 rounded-full bg-cinstit-brown/15" />
                <div className="h-11 w-11 rounded-full bg-cinstit-main/30" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CategoriesSectionFallback() {
  return (
    <section className="relative overflow-hidden bg-cinstit-secondary py-12 md:py-16">
      <div className="site-container relative">
        <SectionHeaderSkeleton />

        <div className="grid grid-cols-3 gap-2.5 [&>*:nth-child(10)]:hidden sm:gap-4 md:grid-cols-4 md:gap-5 md:[&>*:nth-child(9)]:hidden xl:grid-cols-5 xl:[&>*:nth-child(9)]:block xl:[&>*:nth-child(10)]:block">
          {Array.from({ length: 10 }).map((_, index) => (
            <div
              key={index}
              className="rounded-[1.2rem] bg-white p-3 sm:rounded-[1.35rem] sm:p-4"
            >
              <div className="aspect-square rounded-[1rem] bg-cinstit-secondary/70 sm:rounded-[1.15rem]" />
              <div className="mt-2.5 h-5 w-3/4 rounded-full bg-cinstit-secondary/80 sm:mt-3" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
