import { companyProfile } from "./compliance";

export const getOrganizationJsonLd = () =>
  JSON.stringify({
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: companyProfile.siteName,
    alternateName: companyProfile.merchantName,
    url: companyProfile.websiteUrl,
    logo: `${companyProfile.websiteUrl}/logo.png`,
    sameAs: [
      "https://www.facebook.com/cinstit",
      "https://www.instagram.com/cinstit",
    ],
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
