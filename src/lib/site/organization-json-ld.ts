import { companyProfile } from "./compliance";

export const defaultSiteDescription =
  "Descopera la Cinstit o gama variata de produse: de la electronice si electrocasnice, la articole pentru casa, gradina, sport si accesorii auto. Preturi corecte si livrare rapida.";

export const defaultSocialImage = "/og-image.png";

export const socialProfiles = [
  "https://www.facebook.com/profile.php?id=61553780970686",
  "https://www.instagram.com/cinstit.md/",
] as const;

export const getWebsiteJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  // „Cinstit" singur e si adjectiv; numele de domeniu e ce separa magazinul.
  name: `${companyProfile.siteName}.md`,
  alternateName: [companyProfile.siteName, "cinstit md", `Magazin ${companyProfile.siteName}`],
  url: companyProfile.websiteUrl,
  potentialAction: {
    "@type": "SearchAction",
    target: `${companyProfile.websiteUrl}/cauta?q={search_term_string}`,
    "query-input": "required name=search_term_string",
  },
});

export const getOrganizationJsonLd = () => ({
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  name: companyProfile.siteName,
  // The bare name collides with the Romanian adjective "cinstit", which Google
  // answers with dictionary results. The domain and legal forms are what let it
  // resolve the shop as its own entity.
  alternateName: ["Cinstit.md", companyProfile.legalName],
  legalName: companyProfile.legalName,
  identifier: companyProfile.idno,
  url: companyProfile.websiteUrl,
  logo: `${companyProfile.websiteUrl}/logo.png`,
  sameAs: socialProfiles,
  contactPoint: {
    "@type": "ContactPoint",
    telephone: companyProfile.supportPhone,
    email: companyProfile.supportEmail,
    contactType: "customer service",
    areaServed: "MD",
    availableLanguage: ["Romanian", "Russian"],
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: companyProfile.legalAddress,
    addressLocality: "Chișinău",
    addressCountry: "MD",
  },
});
