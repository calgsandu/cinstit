export default function ProductPageLoadingSkeleton() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[5%] top-[14rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[9%] top-[18rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute right-[8%] bottom-[16rem] h-16 w-16 rounded-[1.25rem] opacity-35" />
      <div className="pointer-events-none absolute left-[10%] bottom-[12rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <section className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container animate-pulse py-8 sm:py-10 md:py-12">
          <div className="mb-5 h-5 w-56 rounded-full bg-cinstit-brown/12 sm:h-6 sm:w-72" />
          <div className="h-12 w-60 rounded-full bg-white/80 shadow-[0_18px_35px_-28px_rgba(78,31,0,0.55)] sm:h-14 sm:w-80" />
        </div>
      </section>

      <div className="site-container animate-pulse py-10 md:py-14">
        <div className="space-y-14 md:space-y-18 xl:space-y-24">
          <section className="grid grid-cols-1 gap-7 md:grid-cols-[minmax(0,47%)_minmax(0,53%)] md:gap-5 lg:grid-cols-[minmax(0,45%)_minmax(0,55%)] lg:gap-7 xl:grid-cols-[minmax(0,48%)_minmax(0,52%)] xl:gap-12">
            <div className="space-y-5">
              <div className="rounded-[1.25rem] bg-white p-3 shadow-[0_24px_50px_-32px_rgba(78,31,0,0.18)]">
                <div className="aspect-[351/390] rounded-[1rem] bg-cinstit-secondary" />
                <div className="mt-4 grid grid-cols-4 gap-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-[4.5rem] rounded-lg bg-cinstit-secondary"
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <div className="h-10 w-4/5 rounded-full bg-cinstit-brown/12" />
                <div className="h-6 w-3/5 rounded-full bg-cinstit-brown/10" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 rounded-2xl bg-white/55" />
                <div className="h-20 rounded-2xl bg-white/55" />
              </div>

              <div className="space-y-4">
                <div className="h-6 w-28 rounded-full bg-cinstit-brown/10" />
                <div className="h-16 w-44 rounded-[1rem] bg-cinstit-brown/16" />
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_3.5rem] gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_3.5rem]">
                <div className="col-span-2 h-14 rounded-full bg-cinstit-brown/16 xl:col-span-1" />
                <div className="h-14 rounded-full bg-cinstit-main/22" />
                <div className="h-14 rounded-full bg-white/80" />
              </div>

              <div className="space-y-3 pt-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-5 rounded-full bg-cinstit-brown/10"
                  />
                ))}
              </div>
            </div>
          </section>

          <div className="border-t border-cinstit-brown/8 pt-10 md:pt-14">
            <div className="rounded-[1.75rem] border border-cinstit-brown/8 bg-white/60 p-6">
              <div className="h-6 w-48 rounded-full bg-cinstit-brown/12" />
              <div className="mt-5 space-y-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-5 rounded-full bg-cinstit-brown/10"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
