import Link from "next/link";

type NewsletterUnsubscribePageProps = {
  searchParams?: Promise<{ status?: string }>;
};

const resolveContent = (status?: string) => {
  if (status === "success") {
    return {
      title: "Te-ai dezabonat cu succes",
      description:
        "Adresa ta nu va mai primi newslettere promotionale. Daca te razgandesti, te poti abona din nou oricand din site.",
    };
  }

  if (status === "invalid") {
    return {
      title: "Link de dezabonare invalid",
      description:
        "Linkul este invalid sau a fost modificat. Daca vrei sa te dezabonezi, contacteaza-ne direct si procesam cererea manual.",
    };
  }

  return {
    title: "Nu am putut procesa dezabonarea",
    description:
      "A aparut o problema temporara. Incearca din nou peste cateva momente sau scrie-ne direct pentru a opri newsletterul.",
  };
};

export default async function NewsletterUnsubscribePage({
  searchParams,
}: NewsletterUnsubscribePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const content = resolveContent(resolvedSearchParams.status);

  return (
    <main className="min-h-screen bg-cinstit-secondary px-4 py-16">
      <div className="mx-auto max-w-3xl rounded-[2rem] border border-cinstit-brown/10 bg-white/80 p-8 shadow-[0_30px_70px_-40px_rgba(78,31,0,0.35)] md:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cinstit-brown/56">
          Newsletter
        </p>
        <h1 className="mt-4 font-anton text-4xl leading-none text-cinstit-brown md:text-5xl">
          {content.title}
        </h1>
        <p className="mt-4 max-w-[56ch] text-base leading-7 text-cinstit-browndeschis/86">
          {content.description}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-cinstit-brown bg-cinstit-brown px-5 py-3 text-sm font-semibold text-cinstit-secondary transition hover:bg-cinstit-browndeschis"
          >
            Inapoi pe site
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full border border-cinstit-brown/14 bg-white px-5 py-3 text-sm font-semibold text-cinstit-brown transition hover:border-cinstit-main/40 hover:bg-cinstit-highlight/28"
          >
            Contacteaza-ne
          </Link>
        </div>
      </div>
    </main>
  );
}
