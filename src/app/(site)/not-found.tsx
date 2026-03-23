import Link from "next/link";

export default function SiteNotFound() {
  return (
    <div className="site-container flex min-h-[60vh] flex-col items-center justify-center gap-6 py-20 text-center">
      <div className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/60">
          Eroare 404
        </p>
        <h1 className="font-anton text-4xl text-cinstit-brown">
          Pagina nu a fost gasita
        </h1>
        <p className="text-sm leading-7 text-cinstit-browndeschis/80">
          Pagina pe care o cauti nu exista sau a fost mutata.
        </p>
      </div>
      <Link
        href="/"
        className="rounded-full bg-cinstit-brown px-6 py-3 text-sm font-semibold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
      >
        Inapoi la pagina principala
      </Link>
    </div>
  );
}
