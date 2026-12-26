import type { Metadata } from "next";

import { Manrope, Space_Grotesk } from "next/font/google";

import { Header } from "@/components/interactive";
import { Footer } from "@/components/sections";
import { Preloader } from "@/components/preloader";

import { site } from "@/lib/site";

import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const space = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space",
  display: "swap",
});

export const metadata: Metadata = {
  ...(site.url ? { metadataBase: new URL(site.url) } : {}),
  title: {
    default: "AGENDADO — Digital Growth & Automation Studio",
    template: "%s | AGENDADO",
  },
  description: site.description,
  openGraph: {
    title: "AGENDADO — Digital Growth & Automation Studio",
    description: site.description,
    type: "website",
    siteName: "AGENDADO",
    images: [
      {
        url: "/logo.jpeg",
        width: 1024,
        height: 1024,
        alt: "AGENDADO — Digital Growth & Automation Studio",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "AGENDADO — Digital Growth & Automation Studio",
    description: site.description,
    images: ["/logo.jpeg"],
  },
  robots: {
    index: Boolean(site.url),
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${space.variable}`}
    >
      <body id="top">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "ProfessionalService",
              name: site.name,
              description: site.description,
              email: site.email,
              ...(site.url ? { url: site.url } : {}),
            }),
          }}
        />
        <Preloader />

        <a className="skip-link" href="#main-content">
          Skip to content
        </a>

        <div className="site-frame">
          <Header />

          <div id="main-content" tabIndex={-1}>
            {children}
          </div>

          <Footer />
        </div>
      </body>
    </html>
  );
}
