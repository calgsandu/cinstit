import type { Metadata } from "next";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Politica de confidentialitate",
  description: "Explica modul in care Cinstit colecteaza, foloseste si protejeaza datele personale.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      kicker="Protectia datelor — Legea nr. 133/2011"
      title="Politica de confidentialitate"
      description="Informatii despre datele colectate, temeiurile prelucrarii, drepturile dvs. si modul in care va protejam confidentialitatea."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Operatorul de date</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Operatorul de date cu caracter personal este {companyProfile.legalName}, IDNO{" "}
            {companyProfile.idno}, cu sediul la {companyProfile.legalAddress}. Ne puteti contacta
            la {companyProfile.supportEmail} sau {companyProfile.supportPhone}.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Ce date colectam</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Colectam urmatoarele categorii de date:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>Date de identificare: nume, adresa de email;</li>
            <li>Date de contact: numar de telefon, adrese de livrare;</li>
            <li>Date tranzactionale: istoricul comenzilor, sumele platite, metoda de plata;</li>
            <li>
              Date tehnice: adresa IP (pentru securitate si prevenirea fraudelor), cookie-uri de
              sesiune necesare functionarii site-ului.
            </li>
          </ul>
          <p>
            Datele cardului bancar nu sunt procesate de aplicatie. Acestea sunt introduse exclusiv
            in checkout-ul securizat MAIB, certificat PCI-DSS.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Temeiul legal si scopul prelucrarii
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Prelucram datele in baza urmatoarelor temeiuri legale:</p>
          <ul className="list-inside list-disc space-y-2 pl-2">
            <li>
              <strong>Executarea contractului</strong> (art. 5 lit. b) din Legea 133/2011) —
              procesarea comenzii, livrarea, comunicarile tranzactionale si asistenta post-vanzare;
            </li>
            <li>
              <strong>Obligatie legala</strong> (art. 5 lit. c)) — pastrarea documentelor
              financiar-contabile conform legislatiei fiscale;
            </li>
            <li>
              <strong>Interes legitim</strong> (art. 5 lit. f)) — prevenirea fraudelor,
              securitatea platformei, reconcilierea platilor.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Cui transmitem datele</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Datele sunt partajate exclusiv cu tertii necesari executarii serviciului:
          </p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              <strong>MAIB</strong> — procesarea platilor online (date minime necesare
              tranzactiei);
            </li>
            <li>
              <strong>Furnizori de curierat</strong> — numele, adresa si telefonul destinatarului
              pentru livrare;
            </li>
            <li>
              <strong>Resend / furnizor email transactional</strong> — email si nume pentru
              trimiterea confirmarii comenzii;
            </li>
            <li>
              <strong>Neon / furnizor infrastructura cloud</strong> — stocarea securizata a
              bazei de date.
            </li>
          </ul>
          <p>Nu vindem si nu inchiriem datele dvs. tertilor in scopuri de marketing.</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Durata pastrarii datelor
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Pastram datele pe urmatoarele perioade:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              <strong>Date cont si adrese</strong> — pe durata existentei contului activ; sterse
              la cerere sau la stergerea contului;
            </li>
            <li>
              <strong>Comenzi si date tranzactionale</strong> — minimum{" "}
              <strong>5 ani</strong> de la data tranzactiei, conform obligatiilor contabile si
              fiscale din Republica Moldova (Legea contabilitatii nr. 113/2007);
            </li>
            <li>
              <strong>Loguri de securitate (IP, evenimente)</strong> — maximum{" "}
              <strong>90 de zile</strong>;
            </li>
            <li>
              <strong>Emailuri tranzactionale</strong> — retinute de furnizorul de email conform
              politicii sale proprii.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Cookie-uri</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Folosim urmatoarele categorii de cookie-uri:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              <strong>Cookie-uri strict necesare</strong> — sesiune de autentificare, cos de
              cumparaturi, preferinte checkout. Nu pot fi dezactivate fara a afecta
              functionalitatea site-ului;
            </li>
            <li>
              <strong>Cookie-uri de preferinte</strong> — retinerea acordului dvs. privind
              cookie-urile (stocat in localStorage).
            </li>
          </ul>
          <p>
            Nu utilizam cookie-uri de publicitate sau de tracking terta parte. Puteti gestiona
            preferintele prin bannerul de consimtamant afisat la prima vizita.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Drepturile dvs. privind datele personale
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            In conformitate cu Legea nr. 133/2011, aveti urmatoarele drepturi:
          </p>
          <ul className="list-inside list-disc space-y-2 pl-2">
            <li>
              <strong>Dreptul de acces</strong> — puteti solicita o copie a datelor detinute
              despre dvs.;
            </li>
            <li>
              <strong>Dreptul la rectificare</strong> — puteti corecta datele incorecte sau
              incomplete direct din contul dvs.;
            </li>
            <li>
              <strong>Dreptul la stergere</strong> — puteti solicita stergerea datelor personale
              (cu exceptia celor pastrate din obligatie legala) din sectiunea Profil a contului
              dvs. sau prin email;
            </li>
            <li>
              <strong>Dreptul la portabilitate</strong> — puteti solicita exportul datelor dvs.
              in format structurat (JSON) din sectiunea Profil a contului;
            </li>
            <li>
              <strong>Dreptul la opozitie si restrictionare</strong> — puteti solicita
              incetarea sau limitarea prelucrarii in anumite situatii;
            </li>
            <li>
              <strong>Dreptul de a depune o plangere</strong> — puteti sesiza Centrul National
              pentru Protectia Datelor cu Caracter Personal (CNPDCP), str. Serghei Lazo 48,
              Chisinau, tel. 022 820 801, email: info@datepersonale.md.
            </li>
          </ul>
          <p>
            Pentru exercitarea oricarui drept, contactati-ne la {companyProfile.supportEmail}.
            Raspundem in termen de <strong>30 de zile calendaristice</strong>.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Securitatea datelor</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Aplicam masuri tehnice si organizationale adecvate pentru protejarea datelor:
            conexiuni HTTPS, acces bazat pe roluri, logare audit pentru operatiunile
            administrative, stocarea parolelor in forma criptata. Accesul la datele personale este
            limitat la personalul care are nevoie de acestea pentru indeplinirea atributiilor.
          </p>
        </div>
      </section>
    </LegalPageShell>
  );
}
