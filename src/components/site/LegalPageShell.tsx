import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, ShieldCheck } from "lucide-react";

type LegalPageShellProps = {
  kicker: string;
  title: string;
  description: string;
  children: ReactNode;
};

export function LegalPageShell({
  kicker,
  title,
  description,
  children,
}: LegalPageShellProps) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[6%] top-28 h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[7%] top-40 h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute right-[8%] bottom-20 h-16 w-16 rounded-[1.25rem] opacity-40" />

      <section className="border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-8 md:py-12">
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasa
            </Link>
            <ChevronRight className="h-4 w-4 text-cinstit-brown/55" />
            <span className="font-bold text-cinstit-brown">{title}</span>
          </nav>

          <div className="max-w-[64rem]">
            <p className="section-kicker text-cinstit-browndeschis/74">{kicker}</p>
            <h1 className="mt-3 font-anton text-[clamp(2.4rem,5vw,5rem)] leading-[0.95] text-cinstit-brown">
              {title}
            </h1>
            <p className="mt-4 max-w-[60ch] text-base leading-7 text-cinstit-browndeschis/86 sm:text-lg">
              {description}
            </p>
          </div>
        </div>
      </section>

      <section className="site-container py-10 md:py-14">
        <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/70 p-6 sm:p-8">
          <div className="mb-8 flex items-start gap-4 rounded-[1.4rem] border border-cinstit-brown/8 bg-cinstit-secondary/50 px-4 py-4 text-sm leading-6 text-cinstit-browndeschis/84">
            <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-cinstit-brown" />
            <p>
              Aceasta pagina face parte din suprafata publica de conformare pentru checkout-ul
              MAIB. Clientul trebuie sa o poata consulta usor inainte de plata.
            </p>
          </div>
          <div className="space-y-8">{children}</div>
        </div>
      </section>
    </main>
  );
}

