import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile, complianceLinks } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Termeni și Condiții",
  description:
    "Termeni și condiții pentru comenzile, livrarea, returul și plata online pe Cinstit.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Termeni și Condiții"
      description="Condițiile contractuale aplicabile comenzilor plasate pe platforma Cinstit."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Dispoziții generale</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Website-ul {companyProfile.siteName} este operat de {companyProfile.legalName}, IDNO{" "}
            {companyProfile.idno}, cu adresa juridică {companyProfile.legalAddress}.
          </p>
          <p>
            Prin plasarea unei comenzi sau inițierea plății online, clientul confirmă că a citit,
            a înțeles și acceptă prezenții termeni și condiții în integralitatea lor.
          </p>
          <p>
            Prezenții termeni sunt guvernați de legislația Republicii Moldova, inclusiv Legea nr.
            105/2003 privind protecția consumatorilor și Legea nr. 284/2004 privind comerțul
            electronic.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Plasarea comenzii și achitarea
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Plasarea comenzii se face prin coșul de cumpărături, completarea datelor de contact și
            de livrare și confirmarea comenzii în checkout. Comanda este considerată acceptată după
            confirmarea plății și validarea internă a stocului.
          </p>
          <p>
            Plata online cu cardul este procesată prin MAIB e-commerce. Datele cardului sunt
            introduse exclusiv în pagina securizată MAIB — aplicația nu stochează datele cardului.
            Confirmarea finală a plății este făcută prin callback securizat server-to-server.
          </p>
          <p>
            Prețurile sunt afișate în lei moldovenești (MDL), cu TVA inclus acolo unde este
            aplicabil. Costul total al comenzii, inclusiv livrarea, este afișat înainte de
            confirmarea plății.
          </p>
          <p>
            Prețurile și stocurile sunt preluate de la furnizori și se pot modifica. În cazul unei
            erori evidente de preț sau al indisponibilității produsului, ne rezervăm dreptul de a
            anula comanda înainte de livrare. Clientul este anunțat prompt, iar orice sumă achitată
            este restituită integral.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Condiții de livrare</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Livrarea este efectuată pe teritoriul Republicii Moldova, la adresa indicată de client
            în checkout sau selectată din adresele salvate în cont.
          </p>
          <p>
            Programul standard de suport și procesare este {companyProfile.supportHours}. Termenul
            estimativ de livrare poate varia în funcție de localitate, disponibilitatea produselor
            și curier.
          </p>
          <p>
            Clientul are obligația de a verifica exactitatea datelor de livrare înainte de
            finalizarea comenzii. Informații complete în{" "}
            <Link href={complianceLinks.shippingReturns} className="underline hover:text-cinstit-brown">
              pagina Livrare și retur
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Dreptul de retragere — 14 zile
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            În conformitate cu Legea nr. 105/2003, consumatorul are dreptul de a se retrage din
            contract în termen de <strong>14 zile calendaristice</strong> de la primirea
            produsului, fără a indica un motiv. Procedura completă, produsele exceptate și
            formularul standard de retragere sunt disponibile în{" "}
            <Link href={complianceLinks.shippingReturns} className="underline hover:text-cinstit-brown">
              pagina Livrare și retur
            </Link>
            .
          </p>
          <p>
            Rambursarea pentru retrageri valide se efectuează în cel mult 14 zile de la
            comunicarea deciziei, după recepționarea produsului sau dovezii de expediere.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Garanție legală</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Produsele noi beneficiază de garanție legală de conformitate de minimum{" "}
            <strong>2 ani</strong> de la data livrării, conform legislației Republicii Moldova. În
            caz de neconformitate, clientul are dreptul la reparare, înlocuire sau rambursare.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Protecția datelor personale</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Datele colectate în procesul de comandă sunt folosite pentru procesarea comenzilor,
            livrare, facturare, suport clienți și prevenirea fraudelor, în conformitate cu Legea
            nr. 133/2011 privind protecția datelor cu caracter personal.
          </p>
          <p>
            Clientul are dreptul de acces, rectificare, opoziție și alte drepturi aplicabile
            conform legislației Republicii Moldova privind protecția datelor. Solicitările de
            eliminare sau anonimizare se soluționează în limita obligațiilor legale de păstrare.
            Informații complete în{" "}
            <Link href={complianceLinks.privacy} className="underline hover:text-cinstit-brown">
              Politica de confidențialitate
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Produse și activități neacceptate
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Platforma nu trebuie folosită pentru comercializarea produselor sau serviciilor
            interzise de regulile MAIB și ale sistemelor internaționale de plată, inclusiv jocuri
            de noroc, produse din tutun, droguri, medicamente interzise, escortă, materiale
            pornografice sau alte activități ilicite.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Soluționarea litigiilor
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            În cazul unui litigiu, clientul este încurajat să contacteze mai întâi serviciul de
            suport la {companyProfile.supportEmail} sau {companyProfile.supportPhone}. Ne angajăm
            să răspundem în termen de 5 zile lucrătoare.
          </p>
          <p>
            Consumatorii pot sesiza{" "}
            <strong>Agenția pentru Protecția Consumatorilor și Supravegherea Pieței (APCSP)</strong>{" "}
            din Republica Moldova, cu sediul la str. Vasile Alecsandri 78, Chișinău, tel. 022 27
            47 01, email: consumator@apcsp.md.
          </p>
          <p>
            Litigiile nesoluționate amiabil sunt de competența instanțelor judecătorești din
            Republica Moldova, conform legislației în vigoare.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Legea aplicabilă</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Prezenții termeni și condiții sunt guvernați de legislația Republicii Moldova.
            Comerciantul își rezervă dreptul de a modifica termenii cu notificarea prealabilă a
            clienților prin afișare pe website.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Date de contact</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Denumire juridică: {companyProfile.legalName}</p>
          <p>IDNO: {companyProfile.idno}</p>
          <p>Adresă juridică: {companyProfile.legalAddress}</p>
          <p>Email: {companyProfile.supportEmail}</p>
          <p>Telefon: {companyProfile.supportPhone}</p>
        </div>
      </section>
    </LegalPageShell>
  );
}
