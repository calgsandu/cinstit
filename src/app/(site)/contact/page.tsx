import type { Metadata } from "next";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Contact",
  description: "Datele de contact si identitatea juridica afisate public pentru operarea comenzilor online.",
};

export default function ContactPage() {
  return (
    <LegalPageShell
      kicker="Date de contact"
      title="Contact si identitate juridica"
      description="Informatiile publice pe care clientul trebuie sa le poata consulta usor inainte de plata."
    >
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[1.4rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/70">
            Denumire juridica
          </p>
          <p className="mt-3 text-lg font-semibold text-cinstit-brown">
            {companyProfile.legalName}
          </p>
        </div>

        <div className="rounded-[1.4rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/70">
            IDNO
          </p>
          <p className="mt-3 text-lg font-semibold text-cinstit-brown">{companyProfile.idno}</p>
        </div>

        <div className="rounded-[1.4rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/70">
            Adresa juridica
          </p>
          <p className="mt-3 text-lg font-semibold text-cinstit-brown">
            {companyProfile.legalAddress}
          </p>
        </div>

        <div className="rounded-[1.4rem] border border-cinstit-brown/8 bg-cinstit-secondary/45 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/70">
            Suport clienti
          </p>
          <div className="mt-3 space-y-2 text-sm leading-6 text-cinstit-browndeschis/86">
            <p>{companyProfile.supportEmail}</p>
            <p>{companyProfile.supportPhone}</p>
            <p>{companyProfile.supportAddress}</p>
            <p>{companyProfile.supportHours}</p>
          </div>
        </div>
      </section>
    </LegalPageShell>
  );
}

