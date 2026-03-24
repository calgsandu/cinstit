import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import {
  AccountWelcomeBeacon,
  AuthDialogProvider,
  Footer,
  Navbar,
} from "@/features/storefront";
import { NavbarProvider } from "@/features/storefront/context/NavbarContext";
import NavbarSkeleton from "@/features/storefront/components/NavbarSkeleton";
import { getOrganizationJsonLd } from "@/lib/site/organization-json-ld";
import { companyProfile } from "@/lib/site/compliance";
import { CookieConsentBanner } from "@/components/site/CookieConsentBanner";
import ScrollToTop from "@/components/site/ScrollToTop";

export const metadata: Metadata = {
  title: {
    default: 'Cinstit | Magazin Online: Electronice, Casă, Auto și multe altele',
    template: '%s | Cinstit'
  },
  description: 'Descoperă la Cinstit o gamă variată de produse: de la electronice și electrocasnice, la articole pentru casă, grădină, sport și accesorii auto. Prețuri corecte și livrare rapidă.',
  keywords: [
    'magazin online', 'electronice', 'electrocasnice', 'casa si gradina', 
    'scule constructii', 'produse auto', 'fashion', 'sport si turism', 
    'pet shop', 'Cinstit Moldova'
  ],
  authors: [{ name: 'Cinstit' }],
  creator: 'Cinstit',
  publisher: 'Cinstit',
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
    title: 'Cinstit | Tot ce ai nevoie într-un singur loc',
    description: 'Cumpărături online simple și corecte. De la gadgeturi la piese auto, găsești totul la Cinstit.',
    url: companyProfile.websiteUrl,
    siteName: companyProfile.siteName,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Cinstit - Magazinul tău online de încredere',
      },
    ],
    locale: 'ro_RO',
    type: 'website',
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
  const organizationJsonLd = getOrganizationJsonLd();
  return (
    <>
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
    </>
  );
}
