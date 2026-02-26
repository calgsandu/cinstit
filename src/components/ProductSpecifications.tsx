import type { ProductSpecification } from "@/components/product-types";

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
    <section
      className={`bg-cinstit-secondary border border-cinstit-browndeschis/25 rounded-2xl sm:rounded-[28px] p-4 sm:p-6 lg:p-7 ${className}`}
    >
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-cinstit-brown leading-tight">
          Specificații tehnice
        </h2>
      </div>

      {hasSpecifications ? (
        <dl className="space-y-2.5 sm:space-y-3">
          {specifications!.map((spec) => (
            <div
              key={`${spec.label}-${spec.value}`}
              className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3 border-b border-cinstit-browndeschis/20 pb-3 last:border-none last:pb-0"
            >
              <dt className="text-sm sm:text-base font-semibold text-cinstit-brown/90 uppercase tracking-wide">
                {spec.label}
              </dt>
              <dd className="text-sm sm:text-base text-cinstit-browndeschis flex-1 text-left sm:text-right sm:ml-auto">
                {spec.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="text-center py-10 text-cinstit-browndeschis">
          Specificațiile nu sunt disponibile.
        </div>
      )}
    </section>
  );
}
