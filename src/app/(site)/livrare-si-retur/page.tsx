import type { Metadata } from "next";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Livrare si retur",
  description:
    "Informatii despre livrare, plata, dreptul de retragere din contract si returnarea produselor.",
};

export default function ShippingReturnsPage() {
  return (
    <LegalPageShell
      kicker="Livrare, plata, retur"
      title="Livrare si retur"
      description="Termene operationale, conditii de livrare, dreptul de retragere din contract si politica de retur."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Livrare</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Livrarea este disponibila pe teritoriul Republicii Moldova, la adresa indicata de
            client in checkout. Costul de livrare, intervalul estimativ si eventualele exceptii
            logistice sunt afisate inainte de finalizarea comenzii.
          </p>
          <p>
            Termenul de livrare variaza in functie de localitate, disponibilitatea produsului si
            serviciul de curierat selectat. Termenele estimate sunt indicate in pagina produsului
            si in confirmarea comenzii.
          </p>
          <p>
            Clientul este obligat sa verifice exactitatea datelor de livrare inainte de
            confirmarea comenzii. Orice modificare de adresa ulterioara comenzii se comunica la{" "}
            {companyProfile.supportEmail}.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Achitare</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Plata online este procesata prin MAIB e-commerce. Datele cardului sunt introduse
            exclusiv in pagina securizata MAIB — aplicatia nu proceseaza si nu stocheaza datele
            cardului. Confirmarea reala a platii este efectuata prin callback securizat
            server-to-server.
          </p>
          <p>
            Este disponibila si plata la livrare (ramburs), cu achitarea sumei integrale catre
            curier la momentul primirii coletului.
          </p>
          <p>
            Preturile sunt afisate in lei moldovenesti (MDL), cu TVA inclus acolo unde este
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
            In conformitate cu Legea nr. 105/2003 privind protectia consumatorilor, consumatorul
            are dreptul de a se retrage din contract fara indicarea unui motiv, in termen de{" "}
            <strong>14 zile calendaristice</strong> de la data primirii produsului.
          </p>
          <p>
            Pentru a exercita dreptul de retragere, clientul trebuie sa ne comunice decizia sa
            printr-o declaratie clara transmisa la {companyProfile.supportEmail} sau prin
            formularul de retragere de mai jos, inainte de expirarea termenului de 14 zile.
          </p>
          <p>
            Produsul se returneaza in cel mult 14 zile de la comunicarea deciziei de retragere,
            in starea initiala, cu toate accesoriile si documentele incluse. Costul returului este
            suportat de consumator, cu exceptia cazurilor in care produsul este defect sau livrat
            eronat.
          </p>
          <p>
            Rambursarea se efectueaza in cel mult <strong>14 zile calendaristice</strong> de la
            data la care suntem informati despre decizia de retragere, dupa receptionarea
            produsului sau a dovezii de expediere.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Produse exceptate de la dreptul de retragere
        </h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>Dreptul de retragere nu se aplica pentru:</p>
          <ul className="list-inside list-disc space-y-1 pl-2">
            <li>
              Produse confectionate dupa specificatiile consumatorului sau personalizate in mod
              clar;
            </li>
            <li>Produse care se pot deteriora rapid sau cu durata de valabilitate scurta;</li>
            <li>
              Produse sigilate care nu pot fi returnate din motive de protectie a sanatatii sau de
              igiena, daca sigiliul a fost rupt dupa livrare;
            </li>
            <li>
              Suporturi de stocare sigilate (software, jocuri, muzica) al caror sigiliu a fost
              rupt dupa livrare.
            </li>
          </ul>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">
          Formular standard de retragere din contract
        </h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Puteti folosi formularul de mai jos sau orice alta declaratie clara scrisa, transmisa la{" "}
          {companyProfile.supportEmail}.
        </p>
        <div className="rounded-[1.25rem] border border-cinstit-brown/10 bg-cinstit-secondary/60 p-5 text-sm leading-7 text-cinstit-browndeschis/86">
          <p className="font-semibold text-cinstit-brown">
            Catre: {companyProfile.legalName}
            <br />
            Email: {companyProfile.supportEmail}
          </p>
          <p className="mt-3">
            Prin prezenta, eu/noi (*) va notificam retragerea mea/noastre (*) din contractul de
            vanzare al urmatoarelor bunuri (*):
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
            Semnatura consumatorului/consumatorilor (numai pentru notificare pe hartie):
          </p>
          <p className="mt-1 italic">Data: _______________________</p>
          <p className="mt-3 text-xs text-cinstit-browndeschis/60">
            (*) Se taie mentiunea inutila.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Garantie legala</h2>
        <div className="space-y-3 text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          <p>
            Produsele noi beneficiaza de garantie legala de conformitate de minimum{" "}
            <strong>2 ani</strong> de la data livrarii, conform Legii nr. 105/2003 privind
            protectia consumatorilor. In caz de neconformitate constatata in termen, clientul are
            dreptul la reparare, inlocuire sau rambursare.
          </p>
          <p>
            Cererile de garantie se adreseaza la {companyProfile.supportEmail} sau{" "}
            {companyProfile.supportPhone}, cu indicarea numarului comenzii si descrierea
            defectului.
          </p>
        </div>
      </section>
    </LegalPageShell>
  );
}
