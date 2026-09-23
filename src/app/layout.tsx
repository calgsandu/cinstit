import type { Metadata } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import { Anton, DM_Sans } from "next/font/google";
import { companyProfile } from "@/lib/site/compliance";
import "./globals.css";

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const cryptoRandomUuidPolyfill = `
if (typeof crypto.randomUUID !== "function") {
  Object.defineProperty(crypto, "randomUUID", {
    configurable: true,
    value: function () {
      var bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      var hex = Array.from(bytes, function (byte) {
        return byte.toString(16).padStart(2, "0");
      });
      return [
        hex.slice(0, 4).join(""),
        hex.slice(4, 6).join(""),
        hex.slice(6, 8).join(""),
        hex.slice(8, 10).join(""),
        hex.slice(10).join("")
      ].join("-");
    }
  });
}
`;

export const metadata: Metadata = {
  metadataBase: new URL(companyProfile.websiteUrl),
  title: {
    default: companyProfile.siteName,
    template: `%s | ${companyProfile.siteName}`,
  },
  applicationName: companyProfile.siteName,
  manifest: "/site.webmanifest",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-48x48.png", type: "image/png", sizes: "48x48" },
      { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="ro">
      <body className={`${anton.variable} ${dmSans.variable} antialiased`}>
        {/* Warm the TLS connection to the image CDNs before the first product
            image is requested. In the App Router these <link> tags must NOT be
            wrapped in a manual <head> element (that throws during SSR) — React
            hoists them into <head> on its own. */}
        <link
          rel="preconnect"
          href="https://res.cloudinary.com"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://cdn-ultra.esempla.com"
          crossOrigin="anonymous"
        />
        {/* Polyfill crypto.randomUUID pentru contexte ne-sigure (LAN IP / http),
            unde API-ul lipseste. Injectat prin next/script beforeInteractive ca
            sa NU intre in reconcilierea React (altfel hydration mismatch).
            Nonce-ul e obligatoriu: Next re-creeaza scriptul pe client din
            self.__next_s, iar fara el CSP-ul din middleware il blocheaza. */}
        <Script
          id="crypto-randomuuid-polyfill"
          strategy="beforeInteractive"
          nonce={nonce}
        >
          {cryptoRandomUuidPolyfill}
        </Script>
        {children}
      </body>
    </html>
  );
}
