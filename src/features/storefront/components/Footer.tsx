import Link from "next/link";
import { PaymentAcceptanceStrip } from "@/components/site/PaymentAcceptanceStrip";
import { companyProfile, complianceLinks } from "@/lib/site/compliance";
import {
  Facebook,
  Instagram,
  Youtube,
  Mail,
  Phone,
  MapPin,
  Clock,
  Building2,
} from "lucide-react";

function Footer() {
  const currentYear = new Date().getFullYear();
  const socialLinks = [
    {
      href: "https://www.facebook.com/profile.php?id=61553780970686",
      icon: Facebook,
      label: "Facebook",
    },
    {
      href: "https://www.instagram.com/cinstit.md/",
      icon: Instagram,
      label: "Instagram",
    },
    {
      href: "https://www.youtube.com/@GOJAN.OFICIAL",
      icon: Youtube,
      label: "YouTube",
    },
  ] as const;

  return (
    <footer className="bg-cinstit-secondary">
      <div className="site-container py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                {companyProfile.siteName}
              </h3>
              <div className="space-y-3">
                <p className="text-sm leading-7 text-cinstit-browndeschis/80 text-center sm:text-left">
                 Un magazin online construit în Republica Moldova, cu selecție clară, design memorabil și produse alese pentru casă, familie și ritmul de zi cu zi.
                </p>
                <div className="flex space-x-4 pt-1 justify-center sm:justify-start">
                  {socialLinks.map((item) => {
                    const Icon = item.icon;

                    return (
                      <a
                        key={item.href}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                        className="group relative inline-flex items-center justify-center"
                      >
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-transparent bg-white/55 text-cinstit-browndeschis shadow-[0_16px_30px_-24px_rgba(78,31,0,0.28)] transition hover:bg-cinstit-main/35 hover:text-cinstit-brown group-focus-visible:bg-cinstit-main/35 group-focus-visible:text-cinstit-brown">
                          <Icon size={20} />
                        </span>
                        <span className="pointer-events-none absolute top-full z-10 mt-2 rounded-full border border-cinstit-brown/10 bg-cinstit-main px-3 py-1 text-[11px] font-semibold tracking-[0.12em] text-cinstit-brown opacity-0 shadow-[0_16px_30px_-24px_rgba(78,31,0,0.35)] transition duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                          {item.label}
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Contacte și identitate
              </h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Phone size={16} className="text-cinstit-browndeschis/75" />
                  <span className="text-sm text-cinstit-browndeschis/80">
                    {companyProfile.supportPhone}
                  </span>
                </div>
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Mail size={16} className="text-cinstit-browndeschis/75" />
                  <span className="text-sm text-cinstit-browndeschis/80">
                    {companyProfile.supportEmail}
                  </span>
                </div>
                <div className="flex items-start space-x-3 justify-center sm:justify-start">
                  <MapPin size={16} className="mt-1 text-cinstit-browndeschis/75" />
                  <span className="text-center text-sm text-cinstit-browndeschis/80 sm:text-left">
                    {companyProfile.supportAddress}
                  </span>
                </div>
                <div className="flex items-center space-x-3 justify-center sm:justify-start">
                  <Clock size={16} className="text-cinstit-browndeschis/75" />
                  <span className="text-sm text-cinstit-browndeschis/80">{companyProfile.supportHours}</span>
                </div>
                <div className="flex items-start space-x-3 justify-center sm:justify-start pt-2 border-t border-cinstit-brown/8">
                  <Building2 size={16} className="mt-0.5 text-cinstit-browndeschis/75 shrink-0" />
                  <div className="text-sm text-cinstit-browndeschis/70 space-y-0.5">
                    <p>{companyProfile.legalName}</p>
                    <p>IDNO: {companyProfile.idno}</p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Informații utile
              </h3>
              <div className="space-y-3">
                <Link href={complianceLinks.terms} className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left">
                  Termeni și condiții
                </Link>
                <Link href={complianceLinks.privacy} className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left">
                  Politica de confidențialitate
                </Link>
                <Link href={complianceLinks.shippingReturns} className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left">
                  Livrare și retur
                </Link>
                <Link href={complianceLinks.contact} className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left">
                  Contact
                </Link>
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Comanda și plata
              </h3>
              <div className="space-y-4">
                <Link href="/account" className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left">
                  Contul meu
                </Link>
                <Link href="/account" className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left">
                  Istoricul comenzilor
                </Link>
                <div className="space-y-3 pt-2">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-cinstit-browndeschis/72 text-center sm:text-left">
                    Sisteme de plată afișate
                  </p>
                  <PaymentAcceptanceStrip compact />
                </div>
              </div>
            </div>
          </div>
        </div>

      <div className="bg-cinstit-brown py-3">
        <div className="site-container flex flex-col items-center justify-between gap-2 sm:flex-row">
          <p className="text-sm text-cinstit-secondary/80">
            © {currentYear} {companyProfile.siteName}. Toate drepturile rezervate.
          </p>
          <div className="flex space-x-6 text-sm">
            <Link href={complianceLinks.terms} className="text-cinstit-secondary/80 hover:text-white">
              Termeni și condiții
            </Link>
            <Link href={complianceLinks.privacy} className="text-cinstit-secondary/80 hover:text-white">
              Politica de confidențialitate
            </Link>
            <Link href={complianceLinks.shippingReturns} className="text-cinstit-secondary/80 hover:text-white">
              Livrare și retur
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
