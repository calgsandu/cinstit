import Link from "next/link";
import { getCategoriesNavData } from "@/features/catalog/server";

export default async function SiteNotFound() {
  const { categories } = await getCategoriesNavData();
  return (
    <div className="site-container flex min-h-[60vh] flex-col items-center justify-center gap-6 py-20 text-center">
      <div className="space-y-2">
        <h1 className="display-title">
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
        Înapoi la pagina principala
      </Link>
      <nav aria-label="Categorii" className="flex max-w-3xl flex-wrap justify-center gap-2">
        {categories
          .filter((category) => category.isActive !== false)
          .map((category) => (
            <Link
              key={category.slug}
              href={`/categorie/${category.slug}`}
              className="rounded-full border border-cinstit-brown/10 bg-white/65 px-3.5 py-1.5 text-sm font-semibold text-cinstit-brown transition hover:border-cinstit-brown/30 hover:bg-white"
            >
              {category.name}
            </Link>
          ))}
      </nav>
    </div>
  );
}
