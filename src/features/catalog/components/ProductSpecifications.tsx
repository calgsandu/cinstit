import type { ProductSpecification } from "@/features/catalog/product-types";

interface ProductSpecificationsProps {
  specifications?: ProductSpecification[];
  className?: string;
}

export default function ProductSpecifications({
  specifications,
  className = "",
}: ProductSpecificationsProps) {
  const hasSpecifications = Boolean(
    specifications && specifications.length > 0
  );

  return (
    <section className={`relative ${className}`}>
      <svg
        aria-hidden="true"
        viewBox="0 0 200 80"
        className="pointer-events-none absolute -left-2 top-6 h-8 w-18 text-cinstit-red/30 sm:h-8 sm:w-20 md:-left-4 md:top-8 md:h-10 md:w-24"
      >
        <path
          d="M12 48c20-26 42-26 64 0s44 26 64 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 160 160"
        className="pointer-events-none absolute -right-2 bottom-8 h-10 w-10 text-cinstit-blue/32 sm:h-10 sm:w-10 md:-right-3 md:bottom-10 md:h-14 md:w-14"
      >
        <path
          d="M120 18c-36 6-62 34-60 68 1 19-8 34-20 46"
          fill="none"
          stroke="currentColor"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>
      <div className="pointer-events-none absolute right-[14%] top-3 h-3 w-12 rounded-full bg-cinstit-main/34 sm:h-3 sm:w-12 md:w-14" />
      <div className="pointer-events-none absolute left-[8%] bottom-6 h-4 w-4 rounded-full bg-cinstit-red/22" />
      <div className="relative overflow-hidden rounded-[1.75rem] border border-cinstit-brown/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.34),rgba(255,255,255,0.12))] px-5 py-6 sm:px-7 sm:py-7">
        <div className="pattern-confetti pointer-events-none absolute right-3 top-3 h-14 w-14 rounded-[1rem] opacity-45 sm:right-4 sm:top-4 sm:h-16 sm:w-16 sm:rounded-[1.25rem]" />
        <div className="pointer-events-none absolute left-5 bottom-5 h-3 w-16 rounded-full bg-cinstit-main/35" />
        <div className="relative border-b border-cinstit-brown/10 pb-5">
          <p className="section-kicker text-cinstit-browndeschis/80">
            Detalii tehnice
          </p>
          <h2 className="mt-3 font-anton text-3xl leading-none tracking-[0.01em] text-cinstit-brown sm:text-[2.45rem]">
            Specificații tehnice
          </h2>
        </div>

        {hasSpecifications ? (
          <dl className="relative mt-6 overflow-hidden rounded-[1.25rem] border border-cinstit-brown/8 bg-white/45">
            {specifications!.map((spec, index) => (
              <div
                key={`${spec.label}-${spec.value}`}
                className={`grid gap-2 border-b border-cinstit-brown/8 px-4 py-4 last:border-none sm:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] sm:items-center sm:gap-8 sm:px-5 sm:py-5 ${
                  index % 2 === 0 ? "bg-white/24" : "bg-transparent"
                }`}
              >
                <dt className="text-xs font-bold uppercase tracking-[0.18em] text-cinstit-browndeschis/85 sm:text-sm">
                  {spec.label}
                </dt>
                <dd className="text-sm font-medium leading-7 text-cinstit-brown sm:text-base sm:text-right">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="py-12 text-center text-cinstit-browndeschis">
            Specificațiile nu sunt disponibile.
          </div>
        )}
      </div>
    </section>
  );
}
