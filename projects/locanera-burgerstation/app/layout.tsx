import type { Metadata, Viewport } from "next";

import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/frank-ruhl-libre/700.css";
import "@fontsource/frank-ruhl-libre/900.css";

import SiteLoader from "@/components/SiteLoader";
import { SITE } from "@/lib/site";

import "./globals.css";

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#0a0a0a"
};

export const metadata: Metadata = {
  // indirizzo Netlify previsto: da aggiornare quando il sito è pubblicato
  metadataBase: new URL("https://locanera-burgerstation.netlify.app"),
  title: "L'Oca Nera Burger Station | Burger al Vomero, Napoli",
  description:
    "L'Oca Nera Burger Station, Via Francesco Cilea 119, Vomero, Napoli: burger di Podolica, pollo, maiale nero e veg. Asporto e consegna a domicilio.",
  openGraph: {
    title: "L'Oca Nera Burger Station",
    description: "I burger dell'Oca Nera in via Cilea, al Vomero: da asporto e a domicilio.",
    images: ["/hero/ocanera-exploded.webp"],
    locale: "it_IT",
    type: "website"
  }
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  name: SITE.fullName,
  image: "/hero/ocanera-cutout.webp",
  telephone: SITE.phone,
  url: SITE.officialUrl,
  servesCuisine: ["Burger"],
  address: {
    "@type": "PostalAddress",
    streetAddress: SITE.address.street,
    postalCode: SITE.address.cap,
    addressLocality: SITE.address.city,
    addressCountry: "IT"
  },
  sameAs: [SITE.socials.instagram]
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <SiteLoader />
        {children}
      </body>
    </html>
  );
}
