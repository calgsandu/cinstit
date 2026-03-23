import Link from "next/link";
import Image from "next/image";

export default function GlobalNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-cinstit-secondary px-4 py-20 text-center">
      <div className="relative h-64 w-full max-w-sm">
        <Image
          src="/notFound.png"
          alt="404 - Pagina nu a fost gasita"
          fill
          className="object-contain"
          priority
        />
      </div>

      <div className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cinstit-browndeschis/60">
          Eroare 404
        </p>
        <h1 className="font-anton text-5xl text-cinstit-brown">
          Pagina nu a fost gasita
        </h1>
        <p className="max-w-md text-base leading-7 text-cinstit-browndeschis/80">
          Pagina pe care o cauti nu exista sau a fost mutata. Incearca sa revii la pagina principala.
        </p>
      </div>

      <Link
        href="/"
        className="rounded-full bg-cinstit-brown px-8 py-3 text-base font-semibold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
      >
        Inapoi la pagina principala
      </Link>
    </div>
  );
}
