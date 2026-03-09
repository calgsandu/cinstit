import type { Metadata } from "next";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Termeni si Conditii",
  description:
    "Termeni si conditii pentru comenzile, livrarea, returul si plata online pe Cinstit.",
};

const sections = [
  {
    title: "Dispozitii generale",
    body: [
      `Website-ul ${companyProfile.siteName} este operat de ${companyProfile.legalName}, IDNO ${companyProfile.idno}, cu adresa juridica ${companyProfile.legalAddress}.`,
      "Prin folosirea website-ului, clientul confirma ca a citit si accepta acesti termeni inainte de a plasa o comanda sau de a initia plata online.",
      "Produsele afisate pe website trebuie utilizate conform destinatiei lor si in limitele specificatiilor publicate in pagina fiecarui produs.",
    ],
  },
  {
    title: "Protectia datelor cu caracter personal",
    body: [
      "Datele colectate in procesul de comanda sunt folosite pentru procesarea comenzilor, livrare, facturare, suport clienti si prevenirea fraudelor.",
      "Aplicatia nu colecteaza si nu proceseaza direct datele cardului bancar. Plata se finalizeaza exclusiv in pagina securizata MAIB.",
      "Clientul are dreptul de acces, rectificare, stergere si limitare a prelucrarii datelor, conform legislatiei aplicabile.",
    ],
  },
  {
    title: "Politica de confidentialitate",
    body: [
      "Informatiile despre cont, comanda, adresa si comunicare sunt pastrate doar pe durata necesara executarii obligatiilor contractuale si a obligatiilor legale.",
      "Datele pot fi partajate doar cu furnizori operationali necesari, cum ar fi procesatorul de plati, curierii sau furnizorii de email transactional.",
      "Website-ul foloseste controale tehnice si organizationale pentru a limita accesul neautorizat la datele clientilor.",
    ],
  },
  {
    title: "Plasarea comenzii si posibilitatile de achitare",
    body: [
      "Plasarea comenzii se face prin cosul de cumparaturi, completarea datelor de contact si de livrare si confirmarea comenzii in checkout.",
      "Plata online cu cardul este procesata prin MAIB e-commerce, iar confirmarea finala a platii este facuta doar dupa raspunsul server-to-server validat.",
      "Preturile sunt afisate in MDL, cu TVA inclus acolo unde este aplicabil. Comanda este considerata acceptata dupa confirmarea platii si validarea interna a stocului.",
    ],
  },
  {
    title: "Conditii de livrare",
    body: [
      "Livrarea este efectuata pe teritoriul Republicii Moldova, la adresa indicata de client in checkout sau selectata din adresele salvate in cont.",
      `Programul standard de suport si procesare este ${companyProfile.supportHours}. Termenul estimativ de livrare poate varia in functie de localitate, disponibilitatea produselor si curier.`,
      "Clientul are obligatia de a verifica exactitatea datelor de livrare inainte de finalizarea comenzii.",
    ],
  },
  {
    title: "Produse si activitati neacceptate pentru plata online",
    body: [
      "Platforma nu trebuie folosita pentru comercializarea produselor sau serviciilor interzise de regulile MAIB si ale sistemelor internationale de plata, inclusiv jocuri de noroc, produse din tutun, droguri, medicamente interzise, escorta, materiale pornografice sau alte activitati ilicite.",
      "Daca este identificata o categorie incompatibila cu regulile de acceptare la plata online, comerciantul isi rezerva dreptul de a suspenda listarea sau procesarea comenzii.",
    ],
  },
  {
    title: "Politica de retur",
    body: [
      "Clientul poate solicita returul conform legislatiei aplicabile si politicii de retur publicate pe website, in termenul comunicat pentru categoria de produs relevanta.",
      "Produsele returnate trebuie sa fie insotite de toate accesoriile, documentele si ambalajul relevant, in masura in care acest lucru este rezonabil pentru tipul produsului.",
      "Sumele aprobate pentru retur se restituie prin metoda acceptata operational, dupa validarea eligibilitatii returului.",
    ],
  },
  {
    title: "Date de contact",
    body: [
      `Denumire juridica: ${companyProfile.legalName}`,
      `IDNO: ${companyProfile.idno}`,
      `Adresa juridica: ${companyProfile.legalAddress}`,
      `Email: ${companyProfile.supportEmail}`,
      `Telefon: ${companyProfile.supportPhone}`,
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPageShell
      kicker="Conformare checkout MAIB"
      title="Termeni si Conditii"
      description="Setul contractual minim pe care clientul il poate consulta inainte de initierea platii online."
    >
      {sections.map((section) => (
        <section key={section.title} className="space-y-3">
          <h2 className="text-2xl font-semibold text-cinstit-brown">{section.title}</h2>
          <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
            {section.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>
      ))}
    </LegalPageShell>
  );
}
