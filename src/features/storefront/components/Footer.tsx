import Link from "next/link";
import { PaymentAcceptanceStrip } from "@/components/site/PaymentAcceptanceStrip";
import SmartTooltip from "@/components/site/SmartTooltip";
import { getCategoriesNavData } from "@/features/catalog/server";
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

const FOOTER_CATEGORY_COUNT = 6;

async function Footer() {
  // Meniul de categorii din navbar se monteaza doar la deschidere, deci
  // footer-ul e locul unde fiecare pagina primeste linkuri <a> spre categorii.
  const { categories } = await getCategoriesNavData();
  // Doar cele mai mari categorii: lista completa lungea footer-ul cat trei
  // coloane; restul sunt la un click prin „Toate categoriile".
  const mainCategories = categories
    .filter((category) => category.isActive !== false)
    .sort((a, b) => b.productCount - a.productCount)
    .slice(0, FOOTER_CATEGORY_COUNT);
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
  const phone = companyProfile.supportPhone;
  const phoneDigits = phone.replace(/[^\d+]/g, "");
  // In productie env-ul vine fara spatii (+37360071032): grupat se citeste mai usor.
  const phoneLabel = /^\+373\d{8}$/.test(phoneDigits)
    ? phoneDigits.replace(/^\+373(\d{2})(\d{3})(\d{3})$/, "+373 $1 $2 $3")
    : phone;
  const contactLinks = [
    { href: `tel:${phoneDigits}`, icon: Phone, label: phoneLabel, external: false },
    { href: `mailto:${companyProfile.supportEmail}`, icon: Mail, label: companyProfile.supportEmail, external: false },
    {
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(companyProfile.supportAddress)}`,
      icon: MapPin,
      label: companyProfile.supportAddress,
      external: true,
    },
  ];

  return (
    <footer className="bg-cinstit-secondary">
      <div className="site-container py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                {companyProfile.siteName}
              </h3>
              <div className="space-y-3">
                <p className="text-sm leading-7 text-cinstit-browndeschis/80 text-center sm:text-left">
                 Magazin online din Republica Moldova.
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
                        <SmartTooltip>
                          {item.label}
                        </SmartTooltip>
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
                {contactLinks.map(({ href, icon: Icon, label, external }) => (
                  <a
                    key={href}
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group flex items-start space-x-3 justify-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:justify-start"
                  >
                    <Icon size={16} className="mt-0.5 shrink-0 text-cinstit-browndeschis/75 group-hover:text-cinstit-brown" />
                    <span className="text-center underline decoration-cinstit-brown/25 underline-offset-4 group-hover:decoration-current sm:text-left">
                      {label}
                    </span>
                  </a>
                ))}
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

            <nav aria-label="Categorii">
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Categorii
              </h3>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-1">
                {mainCategories.map((category) => (
                  <li key={category.slug}>
                    <Link href={`/categorie/${category.slug}`} className="block text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown">
                      {category.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/#categorii" className="block text-sm font-semibold text-cinstit-brown hover:text-cinstit-browndeschis">
                    Toate categoriile
                  </Link>
                </li>
              </ul>
            </nav>

            <div>
              <h3 className="mb-4 text-lg font-semibold text-cinstit-brown text-center sm:text-left">
                Informații utile
              </h3>
              <div className="space-y-3">
                <Link href="/despre-noi" className="block text-center text-sm text-cinstit-browndeschis/80 hover:text-cinstit-brown sm:text-left">
                  Despre noi
                </Link>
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
                  <p className="text-xs font-semibold text-cinstit-browndeschis/72 text-center sm:text-left">
                    Sisteme de plată afișate
                  </p>
                  <PaymentAcceptanceStrip compact />
                </div>
              </div>
            </div>
          </div>
        </div>

      <div className="bg-cinstit-brown py-3">
        <div className="site-container flex flex-col flex-wrap items-center justify-between gap-2 sm:flex-row">
          <div className="flex flex-col items-center gap-1 text-sm text-cinstit-secondary/80 sm:flex-row sm:gap-4">
            <p>© {currentYear} {companyProfile.siteName}. Toate drepturile rezervate.</p>
            {/* Creditul studioului care a construit magazinul. Link normal, fara nofollow. */}
            <a
              href="https://tasta.dev"
              className="group inline-flex items-center gap-1.5 hover:text-white"
            >
              <span>Magazin construit de</span>
              <svg
                width="15"
                height="15"
                viewBox="0 0 100 100"
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:translate-y-[2px]"
              >
                <mask id="tasta-keycap" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                  <rect x="2" y="2" width="96" height="96" rx="18" fill="#fff" />
                  <rect x="20" y="20" width="60" height="60" rx="10" stroke="#000" strokeWidth="5" fill="none" />
                  <path d="M36 34 H64 V42 H54 V66 H46 V42 H36 Z" fill="#000" />
                </mask>
                <rect x="2" y="2" width="96" height="96" rx="18" fill="currentColor" mask="url(#tasta-keycap)" />
              </svg>
              <span className="border-b border-current pb-px font-semibold">Tasta</span>
            </a>
          </div>
          {/* Cele trei linkuri cer 428px la 14px, iar containerul are 343px pe
              telefon: pe un rand se rup urat, iar micsorarea pana la incap ar
              cere 11px. Deci coloana pe telefon, rand de la sm in sus. */}
          <div className="flex w-full flex-col items-center gap-1 text-sm sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-6">
            <Link href={complianceLinks.terms} className="whitespace-nowrap text-cinstit-secondary/80 hover:text-white">
              Termeni și condiții
            </Link>
            <Link href={complianceLinks.privacy} className="whitespace-nowrap text-cinstit-secondary/80 hover:text-white">
              Politica de confidențialitate
            </Link>
            <Link href={complianceLinks.shippingReturns} className="whitespace-nowrap text-cinstit-secondary/80 hover:text-white">
              Livrare și retur
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
