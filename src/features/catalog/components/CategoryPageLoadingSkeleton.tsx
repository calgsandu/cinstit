export default function CategoryPageLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-cinstit-main">
      <div className="max-w-[1750px] mx-auto px-4 sm:px-6 py-6 sm:py-8 animate-pulse">
        <div className="h-6 w-72 rounded bg-cinstit-brown/20 mb-6" />
        <div className="h-14 w-80 rounded bg-cinstit-brown/20 mb-8" />

        <div className="flex flex-col lg:flex-row gap-6">
          <aside className="lg:w-80 flex-shrink-0">
            <div className="rounded-3xl p-6 space-y-4 border-2 border-cinstit-browndeschis bg-cinstit-secondary">
              <div className="h-8 w-32 rounded bg-cinstit-brown/20" />
              <div className="h-20 rounded-xl bg-cinstit-brown/10" />
              <div className="h-8 w-28 rounded bg-cinstit-brown/20" />
              <div className="space-y-2">
                <div className="h-6 rounded bg-cinstit-brown/10" />
                <div className="h-6 rounded bg-cinstit-brown/10" />
                <div className="h-6 rounded bg-cinstit-brown/10" />
              </div>
              <div className="h-8 w-28 rounded bg-cinstit-brown/20" />
              <div className="space-y-2">
                <div className="h-6 rounded bg-cinstit-brown/10" />
                <div className="h-6 rounded bg-cinstit-brown/10" />
              </div>
            </div>
          </aside>

          <main className="flex-1">
            <div className="h-12 w-56 rounded-2xl bg-cinstit-secondary border-2 border-cinstit-browndeschis mb-6" />
            <div className="h-6 w-44 rounded bg-cinstit-brown/20 mb-6" />

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="w-full max-w-[300px] min-w-[220px] h-[420px] rounded-3xl border-2 border-cinstit-browndeschis bg-cinstit-secondary p-4"
                >
                  <div className="h-52 rounded-2xl bg-cinstit-brown/10 mb-4" />
                  <div className="h-6 rounded bg-cinstit-brown/20 mb-2" />
                  <div className="h-6 w-3/4 rounded bg-cinstit-brown/20 mb-6" />
                  <div className="h-10 w-1/2 mx-auto rounded bg-cinstit-brown/20 mb-5" />
                  <div className="h-10 rounded-full bg-cinstit-brown/20" />
                </div>
              ))}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
