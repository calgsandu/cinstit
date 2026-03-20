import type { Metadata } from "next";
import {
  AccountWelcomeBeacon,
  AuthDialogProvider,
  Footer,
  Navbar,
} from "@/features/storefront";
import { companyProfile } from "@/lib/site/compliance";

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
        url: '/og-image.jpg', 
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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'OnlineStore', 
    'name': companyProfile.siteName,
    'alternateName': companyProfile.merchantName,
    'url': companyProfile.websiteUrl,
    'logo': `${companyProfile.websiteUrl}/logo.png`,
    'sameAs': [
      'https://www.facebook.com/cinstit',
      'https://www.instagram.com/cinstit'
    ],
    'contactPoint': {
      '@type': 'ContactPoint',
      'telephone': companyProfile.supportPhone,
      'contactType': 'customer service',
      'areaServed': 'MD',
      'availableLanguage': ['Romanian', 'Russian']
    }
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <div>
        <AuthDialogProvider>
          <Navbar />
          {children}
          <Footer />
        </AuthDialogProvider>
      </div>
      <AccountWelcomeBeacon />
    </>
  );
}
