"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { ProductSpecification } from "@/features/catalog/product-types";

interface ProductSpecificationsProps {
  specifications?: ProductSpecification[];
  className?: string;
}

// Cate randuri raman vizibile inainte de „Vezi toate". Fisele lungi au 40+
// atribute si inghiteau pagina intre CTA si recomandari.
const VISIBLE_SPEC_COUNT = 8;

// De la xl fiecare rand e o celula intr-o grila de doua coloane, deci coloana
// de etichete se stramteaza: altfel eticheta ar ocupa jumatate din celula.
// `xl:last:border-b` reda linia pe care `last:border-none` o scotea — cu doua
// coloane, ultimul element din stanga nu mai e si ultimul din lista.
const SpecRow = ({ spec }: { spec: ProductSpecification }) => (
  <div className="grid gap-1 border-b border-cinstit-brown/8 px-1 py-3.5 last:border-none sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] sm:items-baseline sm:gap-8 sm:px-2 sm:py-4 xl:grid-cols-[minmax(0,10.5rem)_minmax(0,1fr)] xl:gap-6 xl:last:border-b">
    <dt className="text-sm font-semibold text-cinstit-brown">{spec.label}</dt>
    <dd className="text-[0.95rem] leading-6 text-cinstit-browndeschis sm:text-[0.98rem] sm:leading-7">
      {spec.value}
    </dd>
  </div>
);

// Doua coloane de la xl in sus, nu de la lg: la 1024px coloana de valori ar
// ramane pe ~235px si valorile lungi s-ar rupe pe trei randuri. Randurile se
// umplu pe orizontala (stanga, dreapta, stanga...), ordinea in care se citeste
// oricum o fisa tehnica.
const SPEC_GRID = "xl:grid xl:grid-cols-2 xl:gap-x-12 2xl:gap-x-16";

export default function ProductSpecifications({
  specifications,
  className = "",
}: ProductSpecificationsProps) {
  // Atributele fara valoare ajungeau live ca randuri goale (Bluetooth,
  // Conectori sursa audio) — le taiem inainte de randare.
  const rows = (specifications ?? []).filter((spec) => spec.value?.trim());
  const visibleRows = rows.slice(0, VISIBLE_SPEC_COUNT);
  const hiddenRows = rows.slice(VISIBLE_SPEC_COUNT);
  // Browserele ascund continutul lui <details> cu `content-visibility: hidden`,
  // nu cu `display: none`, deci elementul nu e re-inserat la redeschidere si
  // animatia CSS (care a rulat deja o data) nu mai porneste. Numaram
  // deschiderile si folosim numarul drept `key`: React remonteaza <dl>, iar
  // animatia pleaca de la capat de fiecare data.
  const [openCount, setOpenCount] = useState(0);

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
      <div className="relative overflow-hidden rounded-[1.75rem] border border-cinstit-brown/10 bg-[#fffaf0] px-5 py-6 sm:px-7 sm:py-7">
        <div className="pattern-confetti pointer-events-none absolute right-3 top-3 h-14 w-14 rounded-[1rem] opacity-45 sm:right-4 sm:top-4 sm:h-16 sm:w-16 sm:rounded-[1.25rem]" />
        <h2 className="section-title relative">Specificații tehnice</h2>

        {rows.length > 0 ? (
          <>
            {/* Randurile stau direct pe cardul sectiunii: al doilea chenar alb
                facea card-in-card-in-card pe telefon. */}
            <dl className={`relative mt-6 ${SPEC_GRID}`}>
              {visibleRows.map((spec) => (
                <SpecRow key={`${spec.label}-${spec.value}`} spec={spec} />
              ))}
            </dl>

            {hiddenRows.length > 0 && (
              <details
                className="group relative mt-1"
                onToggle={(event) => {
                  if (event.currentTarget.open) setOpenCount((count) => count + 1);
                }}
              >
                {/* Buton-text, nu pastila cu chenar: sta sub un tabel, nu e o
                    actiune principala. Sageata roteste, randurile intra printr-o
                    aparitie scurta. */}
                <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-full py-2 pr-2 text-sm font-semibold text-cinstit-browndeschis transition-colors hover:text-cinstit-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/30 [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">
                    Vezi toate specificațiile ({rows.length})
                  </span>
                  <span className="hidden group-open:inline">Ascunde specificațiile</span>
                  <ChevronDown
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform duration-200 ease-out group-open:rotate-180 motion-reduce:transition-none"
                  />
                </summary>
                <dl
                  key={openCount}
                  className={`border-t border-cinstit-brown/8 animate-[spec-reveal_220ms_ease-out] motion-reduce:animate-none ${SPEC_GRID}`}
                >
                  {hiddenRows.map((spec) => (
                    <SpecRow key={`${spec.label}-${spec.value}`} spec={spec} />
                  ))}
                </dl>
              </details>
            )}
          </>
        ) : (
          <div className="py-12 text-center text-cinstit-browndeschis">
            Specificațiile nu sunt disponibile.
          </div>
        )}
      </div>
    </section>
  );
}
