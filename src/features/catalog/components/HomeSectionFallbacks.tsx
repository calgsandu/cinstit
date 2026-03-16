export function ProductsTopSectionFallback() {
  return (
    <section className="section-spacing relative overflow-hidden bg-cinstit-secondary">
      <div className="site-container relative">
        <div className="mb-10 flex flex-col gap-5 md:mb-14 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-4">
            <div className="h-4 w-48 rounded-full bg-white/70" />
            <div className="h-12 w-56 rounded-full bg-white/80" />
            <div className="space-y-3">
              <div className="h-4 w-full max-w-[32rem] rounded-full bg-white/65" />
              <div className="h-4 w-full max-w-[28rem] rounded-full bg-white/55" />
            </div>
          </div>
          <div className="h-12 w-full rounded-full bg-white/80 md:w-72" />
        </div>

        <div className="grid grid-cols-1 gap-5 min-[500px]:grid-cols-2 min-[800px]:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="rounded-[1.5rem] bg-white p-5 shadow-[0_24px_50px_-32px_rgba(78,31,0,0.25)]"
            >
              <div className="mb-5 min-h-[228px] rounded-[1.35rem] bg-cinstit-secondary/85" />
              <div className="space-y-3 px-1">
                <div className="h-6 w-full rounded-full bg-cinstit-secondary/85" />
                <div className="h-6 w-3/4 rounded-full bg-cinstit-secondary/65" />
                <div className="h-8 w-24 rounded-full bg-cinstit-secondary/90" />
              </div>
              <div className="mt-5 flex items-center gap-2">
                <div className="h-12 flex-1 rounded-full bg-cinstit-brown/15" />
                <div className="h-12 w-12 rounded-full bg-cinstit-main/30" />
                <div className="h-12 w-12 rounded-full bg-cinstit-secondary/85" />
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
    <section className="section-spacing relative overflow-hidden bg-cinstit-secondary">
      <div className="site-container relative">
        <div className="mb-12 flex flex-col gap-5 md:mb-16 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-4">
            <div className="h-4 w-44 rounded-full bg-white/70" />
            <div className="h-12 w-40 rounded-full bg-white/80" />
            <div className="space-y-3">
              <div className="h-4 w-full max-w-[34rem] rounded-full bg-white/65" />
              <div className="h-4 w-full max-w-[26rem] rounded-full bg-white/55" />
            </div>
          </div>
          <div className="h-12 w-full rounded-full bg-white/80 md:w-80" />
        </div>

        <div className="grid gap-x-6 gap-y-9 min-[500px]:grid-cols-2 min-[800px]:grid-cols-3 2xl:grid-cols-4 xl:gap-y-10">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="rounded-[1.75rem] bg-white p-4 shadow-[0_22px_45px_-34px_rgba(78,31,0,0.25)]"
            >
              <div className="aspect-square rounded-[1.35rem] bg-cinstit-secondary/85" />
              <div className="mt-4 h-7 w-3/4 rounded-full bg-cinstit-secondary/80" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
