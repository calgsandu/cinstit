export default function CategoryPageLoadingSkeleton() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[5%] top-[14rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[7%] top-[20rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute left-[8%] bottom-[18rem] h-16 w-16 rounded-[1.25rem] opacity-35" />
      <div className="pointer-events-none absolute right-[10%] bottom-[14rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <section className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container animate-pulse py-8 sm:py-10 md:py-12">
          <div className="mb-5 h-5 w-56 rounded-full bg-cinstit-brown/12 sm:h-6 sm:w-72" />
          <div className="space-y-3">
            <div className="h-12 w-52 rounded-full bg-white/80 shadow-[0_18px_35px_-28px_rgba(78,31,0,0.55)] sm:h-14 sm:w-72" />
            <div className="h-5 w-full max-w-[36rem] rounded-full bg-cinstit-brown/10 sm:h-6" />
          </div>
        </div>
      </section>

      <div className="site-container animate-pulse py-10 md:py-14">
        <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)] xl:gap-8">
          <aside className="space-y-4">
            <div className="rounded-[1.9rem] border border-cinstit-brown/8 bg-white/65 p-5">
              <div className="h-4 w-24 rounded-full bg-cinstit-brown/12" />
              <div className="mt-5 h-12 rounded-[1rem] bg-cinstit-secondary/90" />
              <div className="mt-6 h-4 w-28 rounded-full bg-cinstit-brown/12" />
              <div className="mt-3 space-y-3">
                <div className="h-4 rounded-full bg-cinstit-brown/10" />
                <div className="h-4 rounded-full bg-cinstit-brown/10" />
                <div className="h-4 w-5/6 rounded-full bg-cinstit-brown/10" />
              </div>
              <div className="mt-6 h-4 w-24 rounded-full bg-cinstit-brown/12" />
              <div className="mt-3 space-y-3">
                <div className="h-4 rounded-full bg-cinstit-brown/10" />
                <div className="h-4 w-4/5 rounded-full bg-cinstit-brown/10" />
              </div>
            </div>
          </aside>

          <main className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="h-11 w-48 rounded-full bg-white/80 shadow-[0_18px_35px_-28px_rgba(78,31,0,0.55)]" />
              <div className="h-11 w-40 rounded-full bg-white/70" />
            </div>

        <div className="grid grid-cols-1 gap-5 min-[500px]:grid-cols-2 min-[800px]:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="rounded-[1.5rem] bg-white p-5 shadow-[0_24px_50px_-32px_rgba(78,31,0,0.45)]"
                >
                  <div className="mb-5 h-[228px] rounded-[1.35rem] bg-cinstit-secondary" />
                  <div className="space-y-3 px-1">
                    <div className="h-5 rounded-full bg-cinstit-brown/12" />
                    <div className="h-5 w-3/4 rounded-full bg-cinstit-brown/12" />
                    <div className="h-8 w-28 rounded-full bg-cinstit-brown/16" />
                  </div>
                  <div className="mt-6 flex items-center gap-2">
                    <div className="h-12 flex-1 rounded-full bg-cinstit-brown/16" />
                    <div className="h-12 w-12 rounded-full bg-cinstit-main/22" />
                    <div className="h-12 w-12 rounded-full bg-cinstit-secondary" />
                  </div>
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
