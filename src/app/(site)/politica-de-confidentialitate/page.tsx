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
      kicker="Protectia datelor"
      title="Politica de confidentialitate"
      description="Informatii despre datele colectate in cont, checkout, livrare si suport clienti."
    >
      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Ce date colectam</h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Putem colecta numele, adresa de email, numarul de telefon, adresele de livrare,
          istoricul comenzilor si detaliile operationale ale platilor. Datele cardului nu sunt
          procesate de aplicatie si sunt introduse exclusiv in checkout-ul securizat MAIB.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Cum folosim datele</h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Datele sunt folosite pentru confirmarea comenzii, livrare, comunicari tranzactionale,
          reconcilierea platilor, prevenirea fraudelor si asistenta post-vanzare.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Cui putem transmite datele</h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Datele pot fi partajate doar cu terti necesari executarii comenzii, cum ar fi MAIB,
          furnizorii de curierat, furnizorii de email transactional si prestatorii tehnici care
          opereaza infrastructura website-ului.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-semibold text-cinstit-brown">Drepturile clientului</h2>
        <p className="text-sm leading-7 text-cinstit-browndeschis/86 sm:text-base">
          Pentru exercitarea drepturilor de acces, rectificare, stergere sau opozitie, clientul ne
          poate contacta la {companyProfile.supportEmail} sau la {companyProfile.supportPhone}.
        </p>
      </section>
    </LegalPageShell>
  );
}

