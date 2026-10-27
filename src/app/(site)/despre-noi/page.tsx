import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/site/LegalPageShell";
import { companyProfile, complianceLinks } from "@/lib/site/compliance";

export const metadata: Metadata = {
  title: "Despre noi",
  description: `${companyProfile.siteName}.md este magazinul online operat de ${companyProfile.legalName}, cu livrare în toată Republica Moldova.`,
  alternates: { canonical: "/despre-noi" },
};

export default function AboutPage() {
  return (
    <LegalPageShell
      title={`Despre ${companyProfile.siteName}`}
      description="Magazin online din Chișinău, cu livrare în toată Moldova."
      showComplianceNote={false}
    >
      <section className="space-y-4 text-base leading-8 text-cinstit-browndeschis">
        <p>
          {companyProfile.siteName}.md este magazinul online al companiei{" "}
          <strong className="text-cinstit-brown">{companyProfile.legalName}</strong> (IDNO{" "}
          {companyProfile.idno}), cu sediul la {companyProfile.legalAddress}. Vindem electronice,
          electrocasnice, telefoane, produse pentru casă, copii și sport, cu prețuri în lei și
          livrare în toată Republica Moldova.
        </p>
        <p>
          Comenzile se plătesc online cu cardul sau la livrare. Ai 14 zile să returnezi un produs,
          conform{" "}
          <Link href={complianceLinks.shippingReturns} className="font-semibold text-cinstit-brown underline">
            politicii de livrare și retur
          </Link>
          .
        </p>
        <p>
          Ne găsești la {companyProfile.supportPhone}, {companyProfile.supportEmail} sau pe pagina de{" "}
          <Link href={complianceLinks.contact} className="font-semibold text-cinstit-brown underline">
            contact
          </Link>
          , {companyProfile.supportHours.toLowerCase()}.
        </p>
      </section>
    </LegalPageShell>
  );
}
