import type { Metadata } from "next";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Politica de confidențialitate",
  description: "Explică modul în care Cinstit colectează, folosește și protejează datele personale.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      kicker="Protecția datelor — Legea nr. 133/2011"
      title="Politica de confidențialitate"
      description="Informații despre datele colectate, temeiurile prelucrării, drepturile dvs. și modul în care vă protejăm confidențialitatea."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Operatorul de date</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Operatorul de date cu caracter personal este {companyProfile.legalName}, IDNO{" "}
            {companyProfile.idno}, cu sediul la {companyProfile.legalAddress}. Ne puteți contacta
            la {companyProfile.supportEmail} sau {companyProfile.supportPhone}.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Ce date colectăm</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Colectăm următoarele categorii de date:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>Date de identificare: nume, adresă de email;</li>
            <li>Date de contact: număr de telefon, adrese de livrare;</li>
            <li>Date tranzacționale: istoricul comenzilor, sumele plătite, metoda de plată;</li>
            <li>
              Date tehnice: adresa IP (pentru securitate și prevenirea fraudelor), cookie-uri de
              sesiune necesare funcționării site-ului.
            </li>
          </ul>
          <p>
            Datele cardului bancar nu sunt procesate de aplicație. Acestea sunt introduse exclusiv
            în checkout-ul securizat MAIB, certificat PCI-DSS.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Temeiul legal și scopul prelucrării
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Prelucrăm datele în baza următoarelor temeiuri legale:</p>
          <ul className="list-inside list-disc space-y-2 pl-2">
            <li>
              <strong>Executarea contractului</strong> (art. 5 lit. b) din Legea 133/2011) —
              procesarea comenzii, livrarea, comunicările tranzacționale și asistența post-vânzare;
            </li>
            <li>
              <strong>Obligație legală</strong> (art. 5 lit. c)) — păstrarea documentelor
              financiar-contabile conform legislației fiscale;
            </li>
            <li>
              <strong>Interes legitim</strong> (art. 5 lit. f)) — prevenirea fraudelor,
              securitatea platformei, reconcilierea plăților.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Cui transmitem datele</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Datele sunt partajate exclusiv cu terții necesari executării serviciului:
          </p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              <strong>MAIB</strong> — procesarea plăților online (date minime necesare
              tranzacției);
            </li>
            <li>
              <strong>Furnizori de curierat</strong> — numele, adresa și telefonul destinatarului
              pentru livrare;
            </li>
            <li>
              <strong>Resend / furnizor email tranzacțional</strong> — email și nume pentru
              trimiterea confirmării comenzii;
            </li>
            <li>
              <strong>Neon / furnizor infrastructură cloud</strong> — stocarea securizată a
              bazei de date.
            </li>
          </ul>
          <p>Nu vindem și nu închiriem datele dvs. terților în scopuri de marketing.</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Durata păstrării datelor
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Păstrăm datele pe următoarele perioade:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              <strong>Date cont și adrese</strong> — pe durata existenței contului activ;
              eliminate sau anonimizate la cerere, în măsura permisă de lege, ori la
              dezactivarea contului. Anumite date pot fi păstrate separat dacă există o
              obligație legală de arhivare;
            </li>
            <li>
              <strong>Comenzi și date tranzacționale</strong> — minimum{" "}
              <strong>5 ani</strong> de la data tranzacției, conform obligațiilor contabile și
              fiscale din Republica Moldova (Legea contabilității nr. 113/2007);
            </li>
            <li>
              <strong>Loguri de securitate (IP, evenimente)</strong> — maximum{" "}
              <strong>90 de zile</strong>;
            </li>
            <li>
              <strong>Emailuri tranzacționale</strong> — reținute de furnizorul de email conform
              politicii sale proprii.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Cookie-uri</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Folosim următoarele categorii de cookie-uri:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              <strong>Cookie-uri strict necesare</strong> — sesiune de autentificare, coș de
              cumpărături, preferințe checkout. Nu pot fi dezactivate fără a afecta
              funcționalitatea site-ului;
            </li>
            <li>
              <strong>Cookie-uri de preferințe</strong> — reținerea acordului dvs. privind
              cookie-urile (stocat în localStorage).
            </li>
          </ul>
          <p>
            Nu utilizăm cookie-uri de publicitate sau de tracking terță parte. Puteți gestiona
            preferințele prin bannerul de consimțământ afișat la prima vizită.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Drepturile dvs. privind datele personale
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            În conformitate cu Legea nr. 133/2011, aveți următoarele drepturi:
          </p>
          <ul className="list-inside list-disc space-y-2 pl-2">
            <li>
              <strong>Dreptul de acces</strong> — puteți solicita o copie a datelor deținute
              despre dvs.;
            </li>
            <li>
              <strong>Dreptul la rectificare</strong> — puteți corecta datele incorecte sau
              incomplete direct din contul dvs.;
            </li>
            <li>
              <strong>Dreptul de intervenție asupra datelor</strong> — puteți solicita
              corectarea, actualizarea, blocarea sau eliminarea datelor prelucrate contrar
              legii ori care nu mai sînt necesare scopului declarat, cu excepția celor pe care
              sîntem obligați să le păstrăm potrivit legii;
            </li>
            <li>
              <strong>Dreptul la opoziție și restricționare</strong> — puteți solicita
              încetarea sau limitarea prelucrării în situațiile prevăzute de lege;
            </li>
            <li>
              <strong>Exportul datelor contului</strong> — ca facilitate tehnică, puteți
              descărca din secțiunea Profil o copie a datelor principale asociate contului dvs.;
            </li>
            <li>
              <strong>Dreptul de a depune o plângere</strong> — puteți sesiza Centrul Național
              pentru Protecția Datelor cu Caracter Personal (CNPDCP), str. Serghei Lazo 48,
              Chișinău, tel. 022 820 801, email: info@datepersonale.md.
            </li>
          </ul>
          <p>
            Pentru exercitarea oricărui drept, contactați-ne la {companyProfile.supportEmail}.
            Răspundem în termen de <strong>30 de zile calendaristice</strong>.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Securitatea datelor</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Aplicăm măsuri tehnice și organizaționale adecvate pentru protejarea datelor:
            conexiuni HTTPS, acces bazat pe roluri, logare audit pentru operațiunile
            administrative, stocarea parolelor în formă criptată. Accesul la datele personale este
            limitat la personalul care are nevoie de acestea pentru îndeplinirea atribuțiilor.
          </p>
        </div>
      </section>
    </LegalPageShell>
  );
}
