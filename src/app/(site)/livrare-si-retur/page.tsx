import type { Metadata } from "next";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Livrare și retur",
  description:
    "Informații despre livrare, plată, dreptul de retragere din contract și returnarea produselor.",
};

export default function ShippingReturnsPage() {
  return (
    <LegalPageShell
      kicker="Livrare, plată, retur"
      title="Livrare și retur"
      description="Termene operaționale, condiții de livrare, dreptul de retragere din contract și politica de retur."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Livrare</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Livrarea este disponibilă pe teritoriul Republicii Moldova, la adresa indicată de
            client în checkout. Costul de livrare, intervalul estimativ și eventualele excepții
            logistice sunt afișate înainte de finalizarea comenzii.
          </p>
          <p>
            Termenul de livrare variază în funcție de localitate, disponibilitatea produsului și
            serviciul de curierat selectat. Termenele estimate sunt indicate în pagina produsului
            și în confirmarea comenzii.
          </p>
          <p>
            Clientul este obligat să verifice exactitatea datelor de livrare înainte de
            confirmarea comenzii. Orice modificare de adresă ulterioară comenzii se comunică la{" "}
            {companyProfile.supportEmail}.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Achitare</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Plata online este procesată prin MAIB e-commerce. Datele cardului sunt introduse
            exclusiv în pagina securizată MAIB — aplicația nu procesează și nu stochează datele
            cardului. Confirmarea reală a plății este efectuată prin callback securizat
            server-to-server.
          </p>
          <p>
            Este disponibilă și plata la livrare (ramburs), cu achitarea sumei integrale către
            curier la momentul primirii coletului.
          </p>
          <p>
            Prețurile sunt afișate în lei moldovenești (MDL), cu TVA inclus acolo unde este
            aplicabil.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Dreptul de retragere din contract — 14 zile
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            În conformitate cu Legea nr. 105/2003 privind protecția consumatorilor, consumatorul
            are dreptul de a se retrage din contract fără indicarea unui motiv, în termen de{" "}
            <strong>14 zile calendaristice</strong> de la data primirii produsului.
          </p>
          <p>
            Pentru a exercita dreptul de retragere, clientul trebuie să ne comunice decizia sa
            printr-o declarație clară transmisă la {companyProfile.supportEmail} sau prin
            formularul de retragere de mai jos, înainte de expirarea termenului de 14 zile.
          </p>
          <p>
            Produsul se returnează în cel mult 14 zile de la comunicarea deciziei de retragere,
            în starea inițială, cu toate accesoriile și documentele incluse. Costul returului este
            suportat de consumator, cu excepția cazurilor în care produsul este defect sau livrat
            eronat.
          </p>
          <p>
            Rambursarea se efectuează în cel mult <strong>14 zile calendaristice</strong> de la
            data la care suntem informați despre decizia de retragere, după recepționarea
            produsului sau a dovezii de expediere.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Produse exceptate de la dreptul de retragere
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Dreptul de retragere nu se aplică pentru:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              Produse confecționate după specificațiile consumatorului sau personalizate în mod
              clar;
            </li>
            <li>Produse care se pot deteriora rapid sau cu durată de valabilitate scurtă;</li>
            <li>
              Produse sigilate care nu pot fi returnate din motive de protecție a sănătății sau de
              igienă, dacă sigiliul a fost rupt după livrare;
            </li>
            <li>
              Suporturi de stocare sigilate (software, jocuri, muzică) al căror sigiliu a fost
              rupt după livrare.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Formular standard de retragere din contract
        </h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Puteți folosi formularul de mai jos sau orice altă declarație clară scrisă, transmisă la{" "}
          {companyProfile.supportEmail}.
        </p>
        <div className="rounded-[1.25rem] border border-cinstit-brown/10 bg-cinstit-secondary/60 p-5 text-sm leading-7 text-cinstit-browndeschis/86">
          <p className="font-semibold text-cinstit-brown">
            Către: {companyProfile.legalName}
            <br />
            Email: {companyProfile.supportEmail}
          </p>
          <p className="mt-3">
            Prin prezenta, eu/noi (*) vă notificăm retragerea mea/noastre (*) din contractul de
            vânzare al următoarelor bunuri (*):
          </p>
          <p className="mt-2 italic">Produsele comandate: _______________________</p>
          <p className="mt-1 italic">Comandate la data (*): _______________________</p>
          <p className="mt-1 italic">Primite la data (*): _______________________</p>
          <p className="mt-1 italic">
            Numele consumatorului/consumatorilor: _______________________
          </p>
          <p className="mt-1 italic">
            Adresa consumatorului/consumatorilor: _______________________
          </p>
          <p className="mt-3 italic">
            Semnătura consumatorului/consumatorilor (numai pentru notificare pe hârtie):
          </p>
          <p className="mt-1 italic">Data: _______________________</p>
          <p className="mt-3 text-xs text-cinstit-browndeschis/60">
            (*) Se taie mențiunea inutilă.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Garanție legală</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Produsele noi beneficiază de garanție legală de conformitate de minimum{" "}
            <strong>2 ani</strong> de la data livrării, conform Legii nr. 105/2003 privind
            protecția consumatorilor. În caz de neconformitate constatată în termen, clientul are
            dreptul la reparare, înlocuire sau rambursare.
          </p>
          <p>
            Cererile de garanție se adresează la {companyProfile.supportEmail} sau{" "}
            {companyProfile.supportPhone}, cu indicarea numărului comenzii și descrierea
            defectului.
          </p>
        </div>
      </section>
    </LegalPageShell>
  );
}
