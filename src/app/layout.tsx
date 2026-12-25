import type { Metadata } from "next";

import { Manrope, Space_Grotesk } from "next/font/google";

import { Header } from "@/components/interactive";
import { Footer } from "@/components/sections";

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
