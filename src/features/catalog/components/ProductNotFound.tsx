import Image from "next/image";
import Link from "next/link";

export default function ProductNotFound() {
  return (
    <main className="min-h-[80vh] bg-cinstit-main flex items-center justify-center px-4 py-16">
      <div className="max-w-5xl w-full flex flex-col-reverse md:flex-row items-center gap-8 md:gap-12">
        <div className="text-center md:text-left">
          <h1 className="text-5xl md:text-6xl font-extrabold text-cinstit-brown">
            Produs negăsit
          </h1>
          <p className="mt-2 text-xl md:text-2xl font-semibold text-cinstit-browndeschis">
            Ne pare rău, produsul nu a fost găsit.
          </p>
          <p className="mt-3 text-cinstit-browndeschis/80 max-w-md">
            Se pare că produsul pe care îl cauți nu există sau a fost mutat.
            Întoarce-te pe pagina principală și continuă navigarea.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-block bg-cinstit-brown text-cinstit-secondary px-6 py-3 rounded-full font-bold"
            >
              Înapoi la început
            </Link>
          </div>
        </div>

        <div className="relative w-full md:w-1/2 h-64 sm:h-80 md:h-96">
          <Image
            src="/logoresized.png"
            alt="Produs negăsit"
            fill
            priority
            className="object-contain"
          />
        </div>
      </div>
    </main>
  );
}
