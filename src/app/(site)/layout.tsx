import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import {
  AccountWelcomeBeacon,
  AuthDialogProvider,
  Footer,
  Navbar,
  NavbarProvider,
  NavbarSkeleton,
} from "@/features/storefront";
import {
  defaultSiteDescription,
  defaultSocialImage,
  getOrganizationJsonLd,
  getWebsiteJsonLd,
} from "@/lib/site/organization-json-ld";
import { companyProfile } from "@/lib/site/compliance";
import { StorefrontToastProvider } from "@/features/commerce";
import { CookieConsentBanner } from "@/components/site/CookieConsentBanner";
import ScrollToTop from "@/components/site/ScrollToTop";
import { safeJsonLd } from "@/lib/utils/normalizers";

export const metadata: Metadata = {
  title: {
    default: `${companyProfile.siteName} | Magazin Online: Electronice, Casa, Auto si multe altele`,
    template: `%s | ${companyProfile.siteName}`,
  },
  description: defaultSiteDescription,
  keywords: [
    "magazin online",
    "electronice",
    "electrocasnice",
    "casa si gradina",
    "scule constructii",
    "produse auto",
    "fashion",
    "sport si turism",
    "pet shop",
    `${companyProfile.siteName} Moldova`,
  ],
  authors: [{ name: companyProfile.siteName }],
  creator: companyProfile.siteName,
  publisher: companyProfile.siteName,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(companyProfile.websiteUrl),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: `${companyProfile.siteName} | Tot ce ai nevoie intr-un singur loc`,
    description: defaultSiteDescription,
    url: companyProfile.websiteUrl,
    siteName: companyProfile.siteName,
    images: [
      {
        url: defaultSocialImage,
        width: 1200,
        height: 630,
        alt: `${companyProfile.siteName} - Magazinul tau online de incredere`,
      },
    ],
    locale: "ro_RO",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: `${companyProfile.siteName} | Tot ce ai nevoie intr-un singur loc`,
    description: defaultSiteDescription,
    images: [defaultSocialImage],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const organizationJsonLd = safeJsonLd(getOrganizationJsonLd());
  const websiteJsonLd = safeJsonLd(getWebsiteJsonLd());
  return (
    <>
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: websiteJsonLd }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: organizationJsonLd }}
      />
      <ScrollToTop />
      <div>
        <NavbarProvider>
          <AuthDialogProvider>
            <Suspense fallback={<NavbarSkeleton />}>
              <Navbar />
            </Suspense>
            {children}
            <Footer />
          </AuthDialogProvider>
        </NavbarProvider>
      </div>
      <AccountWelcomeBeacon />
      <CookieConsentBanner />
      <StorefrontToastProvider />
    </>
  );
}
