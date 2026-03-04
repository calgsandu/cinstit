"use client";

import { Mail, Lock, ArrowRight, Chrome } from "lucide-react";
import Link from "next/link";

export default function AccountPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-cinstit-secondary">
      <div className="pointer-events-none absolute left-[4%] top-[14rem] h-14 w-14 rounded-full border-[8px] border-cinstit-main/20" />
      <div className="pointer-events-none absolute right-[8%] top-[18rem] h-4 w-16 rounded-full bg-cinstit-red/20" />
      <div className="pattern-confetti pointer-events-none absolute left-[10%] bottom-[18rem] h-16 w-16 rounded-[1.25rem] opacity-40" />
      <div className="pointer-events-none absolute right-[9%] bottom-[14rem] h-4 w-4 rounded-full bg-cinstit-blue/24" />

      <section className="relative overflow-hidden border-b border-cinstit-brown/8 bg-[linear-gradient(180deg,rgba(254,186,23,0.1),rgba(248,244,225,0))]">
        <div className="site-container py-8 sm:py-10 md:py-12">
          <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-cinstit-browndeschis/82 sm:text-base">
            <Link href="/" className="transition-colors hover:text-cinstit-brown">
              Acasa
            </Link>
            <span className="text-cinstit-brown/45">/</span>
            <span className="font-bold text-cinstit-brown">Contul Meu</span>
          </nav>

          <div className="max-w-[56rem] space-y-4">
            <p className="section-kicker text-cinstit-browndeschis/78">Autentificare</p>
            <h1 className="font-anton text-[clamp(2.8rem,6vw,5.6rem)] leading-[0.94] tracking-[0.01em] text-cinstit-brown">
              Intra in cont
            </h1>
            <p className="max-w-[58ch] text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
              Acceseaza comenzile, favoritele si istoricul tau. Pagina este pregatita
              si pentru autentificare cu Google, pe care o poti conecta imediat ce
              adaugi providerul.
            </p>
          </div>
        </div>
      </section>

      <section className="site-container py-10 md:py-14">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(22rem,0.85fr)] xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-8">
          <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/45 p-6 sm:p-8">
            <div className="max-w-[34rem] space-y-6">
              <div className="space-y-3">
                <p className="section-kicker text-cinstit-browndeschis/70">
                  Beneficii cont
                </p>
                <h2 className="text-3xl font-semibold leading-tight text-cinstit-brown sm:text-4xl">
                  Totul ramane la indemana
                </h2>
                <p className="text-base leading-7 text-cinstit-browndeschis/88 sm:text-lg">
                  Dupa login vei putea gestiona comenzile mai rapid, salva produse,
                  urmari statusul si continua checkout-ul fara sa reintroduci datele de fiecare data.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.5rem] border border-cinstit-brown/8 bg-cinstit-secondary/65 p-4">
                  <p className="text-sm font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/78">
                    Favorite
                  </p>
                  <p className="mt-3 text-base font-semibold text-cinstit-brown">
                    Pastrezi produsele salvate intr-un singur loc.
                  </p>
                </div>

                <div className="rounded-[1.5rem] border border-cinstit-brown/8 bg-cinstit-secondary/65 p-4">
                  <p className="text-sm font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/78">
                    Comenzi
                  </p>
                  <p className="mt-3 text-base font-semibold text-cinstit-brown">
                    Vezi rapid istoricul si stadiul fiecarei comenzi.
                  </p>
                </div>
              </div>

              <div className="rounded-[1.5rem] border border-cinstit-brown/8 bg-cinstit-highlight/28 p-5">
                <p className="text-sm font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/78">
                  In curand
                </p>
                <p className="mt-3 text-base font-semibold text-cinstit-brown">
                  Login cu Google si flux complet de creare cont, in acelasi ecran.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-cinstit-brown/8 bg-white/55 p-5 shadow-[0_24px_50px_-36px_rgba(78,31,0,0.45)] sm:p-6">
            <div className="space-y-5">
              <div className="space-y-2">
                <p className="section-kicker text-cinstit-browndeschis/70">
                  Login clasic
                </p>
                <h2 className="text-2xl font-semibold text-cinstit-brown">
                  Bine ai revenit
                </h2>
              </div>

              <form className="space-y-4">
                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                    Email
                  </span>
                  <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/70 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                    <Mail className="h-5 w-5 text-cinstit-brown/60" />
                    <input
                      type="email"
                      placeholder="nume@exemplu.com"
                      className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                    />
                  </span>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-semibold text-cinstit-brown">
                    Parola
                  </span>
                  <span className="flex items-center gap-3 rounded-[1.1rem] border border-cinstit-brown/10 bg-cinstit-secondary/70 px-4 py-3 focus-within:ring-2 focus-within:ring-cinstit-brown/20">
                    <Lock className="h-5 w-5 text-cinstit-brown/60" />
                    <input
                      type="password"
                      placeholder="Introdu parola"
                      className="w-full bg-transparent text-cinstit-brown outline-none placeholder:text-cinstit-brown/40"
                    />
                  </span>
                </label>

                <div className="flex items-center justify-between gap-3 text-sm">
                  <label className="flex items-center gap-2 text-cinstit-browndeschis">
                    <input type="checkbox" className="h-4 w-4 accent-cinstit-brown" />
                    <span>Tine-ma minte</span>
                  </label>
                  <button
                    type="button"
                    className="font-semibold text-cinstit-brown/75 transition hover:text-cinstit-brown"
                  >
                    Ai uitat parola?
                  </button>
                </div>

                <button
                  type="submit"
                  className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-cinstit-brown px-5 py-3 text-base font-bold text-cinstit-secondary transition hover:bg-cinstit-browndeschis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/35"
                >
                  <span>Continua</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </form>

              <div className="relative py-1">
                <div className="absolute inset-x-0 top-1/2 h-px bg-cinstit-brown/10" />
                <span className="relative inline-block bg-white/55 pr-3 text-sm font-semibold text-cinstit-browndeschis">
                  sau
                </span>
              </div>

              <button
                type="button"
                className="inline-flex min-h-[3.5rem] w-full items-center justify-center gap-3 rounded-full border border-cinstit-brown/10 bg-white px-5 py-3 text-base font-semibold text-cinstit-brown transition hover:bg-cinstit-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cinstit-brown/25"
              >
                <Chrome className="h-5 w-5" />
                <span>Continua cu Google</span>
              </button>

              <p className="text-center text-sm leading-6 text-cinstit-browndeschis/82">
                Nu ai cont inca? Fluxul de creare cont poate intra aici in acelasi layout,
                sub forma de tab sau switch intre login si sign up.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
