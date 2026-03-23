import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile, complianceLinks } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Termeni si Conditii",
  description:
    "Termeni si conditii pentru comenzile, livrarea, returul si plata online pe Cinstit.",
};

export default function TermsPage() {
  return (
    <LegalPageShell
      kicker="Conformare legislativa"
      title="Termeni si Conditii"
      description="Conditiile contractuale aplicabile comenzilor plasate pe platforma Cinstit."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Dispozitii generale</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Website-ul {companyProfile.siteName} este operat de {companyProfile.legalName}, IDNO{" "}
            {companyProfile.idno}, cu adresa juridica {companyProfile.legalAddress}.
          </p>
          <p>
            Prin plasarea unei comenzi sau initierea platii online, clientul confirma ca a citit,
            a inteles si accepta prezentii termeni si conditii in integralitatea lor.
          </p>
          <p>
            Prezentii termeni sunt guvernati de legislatia Republicii Moldova, inclusiv Legea nr.
            105/2003 privind protectia consumatorilor si Legea nr. 284/2004 privind comertul
            electronic.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Plasarea comenzii si achitarea
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Plasarea comenzii se face prin cosul de cumparaturi, completarea datelor de contact si
            de livrare si confirmarea comenzii in checkout. Comanda este considerata acceptata dupa
            confirmarea platii si validarea interna a stocului.
          </p>
          <p>
            Plata online cu cardul este procesata prin MAIB e-commerce. Datele cardului sunt
            introduse exclusiv in pagina securizata MAIB — aplicatia nu stocheaza datele cardului.
            Confirmarea finala a platii este facuta prin callback securizat server-to-server.
          </p>
          <p>
            Preturile sunt afisate in lei moldovenesti (MDL), cu TVA inclus acolo unde este
            aplicabil. Costul total al comenzii, inclusiv livrarea, este afisat inainte de
            confirmarea platii.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Conditii de livrare</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Livrarea este efectuata pe teritoriul Republicii Moldova, la adresa indicata de client
            in checkout sau selectata din adresele salvate in cont.
          </p>
          <p>
            Programul standard de suport si procesare este {companyProfile.supportHours}. Termenul
            estimativ de livrare poate varia in functie de localitate, disponibilitatea produselor
            si curier.
          </p>
          <p>
            Clientul are obligatia de a verifica exactitatea datelor de livrare inainte de
            finalizarea comenzii. Informatii complete in{" "}
            <Link href={complianceLinks.shippingReturns} className="underline hover:text-cinstit-brown">
              pagina Livrare si retur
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
            In conformitate cu Legea nr. 105/2003, consumatorul are dreptul de a se retrage din
            contract in termen de <strong>14 zile calendaristice</strong> de la primirea
            produsului, fara a indica un motiv. Procedura completa, produsele exceptate si
            formularul standard de retragere sunt disponibile in{" "}
            <Link href={complianceLinks.shippingReturns} className="underline hover:text-cinstit-brown">
              pagina Livrare si retur
            </Link>
            .
          </p>
          <p>
            Rambursarea pentru retrageri valide se efectueaza in cel mult 14 zile de la
            comunicarea deciziei, dupa receptionarea produsului sau dovezii de expediere.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Garantie legala</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Produsele noi beneficiaza de garantie legala de conformitate de minimum{" "}
            <strong>2 ani</strong> de la data livrarii, conform legislatiei Republicii Moldova. In
            caz de neconformitate, clientul are dreptul la reparare, inlocuire sau rambursare.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Protectia datelor personale</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Datele colectate in procesul de comanda sunt folosite pentru procesarea comenzilor,
            livrare, facturare, suport clienti si prevenirea fraudelor, in conformitate cu Legea
            nr. 133/2011 privind protectia datelor cu caracter personal.
          </p>
          <p>
            Clientul are dreptul de acces, rectificare, stergere, portabilitate si opozitie
            privind datele sale. Informatii complete in{" "}
            <Link href={complianceLinks.privacy} className="underline hover:text-cinstit-brown">
              Politica de confidentialitate
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Produse si activitati neacceptate
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Platforma nu trebuie folosita pentru comercializarea produselor sau serviciilor
            interzise de regulile MAIB si ale sistemelor internationale de plata, inclusiv jocuri
            de noroc, produse din tutun, droguri, medicamente interzise, escorta, materiale
            pornografice sau alte activitati ilicite.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Solutionarea litigiilor
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            In cazul unui litigiu, clientul este incurajat sa contacteze mai intai serviciul de
            suport la {companyProfile.supportEmail} sau {companyProfile.supportPhone}. Ne angajam
            sa raspundem in termen de 5 zile lucratoare.
          </p>
          <p>
            Consumatorii pot sesiza{" "}
            <strong>Agentia pentru Protectia Consumatorilor si Supravegherea Pietei (APCSP)</strong>{" "}
            din Republica Moldova, cu sediul la str. Vasile Alecsandri 78, Chisinau, tel. 022 27
            47 01, email: consumator@apcsp.md.
          </p>
          <p>
            Litigiile nesolutionate amiabil sunt de competenta instantelor judecatoresti din
            Republica Moldova, conform legislatiei in vigoare.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Legea aplicabila</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Prezentii termeni si conditii sunt guvernati de legislatia Republicii Moldova.
            Comerciantul isi rezerva dreptul de a modifica termenii cu notificarea prealabila a
            clientilor prin afisare pe website.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Date de contact</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Denumire juridica: {companyProfile.legalName}</p>
          <p>IDNO: {companyProfile.idno}</p>
          <p>Adresa juridica: {companyProfile.legalAddress}</p>
          <p>Email: {companyProfile.supportEmail}</p>
          <p>Telefon: {companyProfile.supportPhone}</p>
        </div>
      </section>
    </LegalPageShell>
  );
}
