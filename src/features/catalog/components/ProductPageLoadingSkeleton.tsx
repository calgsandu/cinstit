export default function ProductPageLoadingSkeleton() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[5%] top-[14rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[9%] top-[18rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute right-[8%] bottom-[16rem] h-16 w-16 rounded-[1.25rem] opacity-35" />
      <div className="pointer-events-none absolute left-[10%] bottom-[12rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <div className="site-container animate-pulse py-10 md:py-14">
        <div className="space-y-14 md:space-y-18 xl:space-y-24">
          <section className="grid grid-cols-1 items-start gap-7 md:gap-8 lg:grid-cols-[minmax(0,44%)_minmax(0,56%)] lg:gap-8 xl:grid-cols-[minmax(0,46%)_minmax(0,54%)] xl:gap-14">
            {/* Left: image card with thumbnails overlaid at the bottom */}
            <div className="relative rounded-[1.75rem] bg-white p-3 shadow-[0_24px_50px_-32px_rgba(78,31,0,0.18)]">
              <div className="relative flex h-[26.75rem] items-center justify-center sm:h-[29.25rem] md:h-[31rem] xl:aspect-[351/390] xl:h-auto">
                <div className="aspect-[351/427] w-full max-w-[22rem] rounded-[1rem] bg-cinstit-secondary sm:max-w-[24rem] md:h-[88%] md:w-[88%] md:max-w-[26rem] lg:h-full lg:w-full lg:max-w-none" />

                <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2.5 px-3 sm:bottom-5 sm:gap-3 md:bottom-4 md:gap-2 lg:bottom-5 xl:bottom-6">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div
                      key={index}
                      className="h-12 w-12 rounded-2xl bg-white shadow-[0_10px_25px_-18px_rgba(78,31,0,0.4)] ring-1 ring-cinstit-brown/8"
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Right: details in the real order */}
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="h-9 w-4/5 rounded-full bg-cinstit-brown/12" />
                <div className="h-9 w-3/5 rounded-full bg-cinstit-brown/12" />
                <div className="space-y-2 pt-2">
                  <div className="h-4 w-full rounded-full bg-cinstit-brown/10" />
                  <div className="h-4 w-11/12 rounded-full bg-cinstit-brown/10" />
                  <div className="h-4 w-10/12 rounded-full bg-cinstit-brown/10" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="h-20 rounded-2xl bg-white/55" />
                <div className="h-20 rounded-2xl bg-white/55" />
              </div>

              <div className="space-y-3">
                <div className="h-4 w-24 rounded-full bg-cinstit-brown/10" />
                <div className="flex flex-wrap gap-2.5">
                  <div className="h-12 w-32 rounded-full bg-white/70" />
                  <div className="h-12 w-28 rounded-full bg-white/70" />
                  <div className="h-12 w-28 rounded-full bg-white/70" />
                </div>
              </div>

              <div className="space-y-3">
                <div className="h-4 w-24 rounded-full bg-cinstit-brown/10" />
                <div className="flex flex-wrap gap-2.5">
                  <div className="h-12 w-24 rounded-full bg-white/70" />
                  <div className="h-12 w-24 rounded-full bg-white/70" />
                  <div className="h-12 w-24 rounded-full bg-white/70" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="h-12 w-52 rounded-[1rem] bg-cinstit-brown/16" />
                <div className="h-1.5 w-28 rounded-full bg-cinstit-main/40" />
              </div>

              <div className="grid grid-cols-[minmax(0,1fr)_3.5rem] gap-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,9rem)]">
                <div className="h-14 rounded-full bg-cinstit-brown/16" />
                <div className="h-14 rounded-full bg-cinstit-main/22" />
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
