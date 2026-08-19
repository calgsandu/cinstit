export default function WishlistPageLoadingSkeleton() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[4%] top-[16rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[8%] top-[20rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute left-[8%] bottom-[22rem] h-16 w-16 rounded-[1.25rem] opacity-35" />
      <div className="pointer-events-none absolute right-[8%] bottom-[16rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <div className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container animate-pulse py-8 sm:py-10 md:py-12">
          <div className="mb-5 h-5 w-48 rounded-full bg-cinstit-brown/12 sm:h-6 sm:w-64" />
          <div className="space-y-3">
            <div className="h-12 w-64 rounded-full bg-white/80 shadow-[0_18px_35px_-28px_rgba(78,31,0,0.55)] sm:h-14 sm:w-80" />
            <div className="h-5 w-full max-w-[34rem] rounded-full bg-cinstit-brown/10 sm:h-6" />
          </div>
        </div>
      </div>

      <div className="site-container animate-pulse py-10 md:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-[50rem] space-y-4">
            <div className="h-4 w-28 rounded-full bg-cinstit-brown/12" />
            <div className="h-12 w-64 rounded-full bg-cinstit-brown/16 sm:h-14 sm:w-80" />
            <div className="h-5 w-full max-w-[35rem] rounded-full bg-cinstit-brown/10 sm:h-6" />
          </div>

          <div className="h-[3.25rem] w-44 rounded-full bg-cinstit-brown/16" />
        </div>

        <div className="mb-6 flex items-center justify-between gap-3 border-b border-cinstit-brown/8 pb-4">
          <div className="h-4 w-36 rounded-full bg-cinstit-brown/12" />
          <div className="h-10 w-36 rounded-full bg-cinstit-highlight/45" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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
                <div className="h-12 w-12 rounded-full bg-red-50" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
