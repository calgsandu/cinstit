export default function ProductPageLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-cinstit-main">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-5 sm:py-8 md:py-10 animate-pulse">
        <div className="bg-cinstit-secondary rounded-[28px] sm:rounded-[34px] p-4 sm:p-6 md:p-8 lg:p-9 max-w-8xl mx-auto border border-cinstit-browndeschis/50 shadow-[0_8px_30px_rgba(78,31,0,0.08)]">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <div className="h-[360px] sm:h-[420px] rounded-2xl bg-cinstit-brown/10 mb-4" />
              <div className="grid grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="h-20 rounded-xl bg-cinstit-brown/10" />
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="h-8 w-2/3 rounded bg-cinstit-brown/20" />
              <div className="h-6 w-1/3 rounded bg-cinstit-brown/20" />
              <div className="h-12 w-44 rounded bg-cinstit-brown/20" />
              <div className="h-12 w-full rounded-2xl bg-cinstit-brown/20" />
              <div className="h-20 w-full rounded-2xl bg-cinstit-brown/10" />
              <div className="space-y-2 pt-4">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-6 w-full rounded bg-cinstit-brown/10" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
