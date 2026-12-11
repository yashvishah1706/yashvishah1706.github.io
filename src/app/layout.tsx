import Nav from "@/components/nav";
import { P } from "@/lib/site";
import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

const description = `${P.name}: ${P.headline}. ${P.pitch.split(".")[0]}.`;

export const metadata: Metadata = {
  metadataBase: new URL(P.siteUrl),
  title: { default: `${P.name} | ${P.headline}`, template: `%s | ${P.name}` },
  description,
  openGraph: {
    title: P.name,
    description,
    url: P.siteUrl,
    siteName: P.name,
    locale: "en_US",
    type: "website",
    ...(P.photo ? { images: [{ url: `/${P.photo}` }] } : {}),
  },
  twitter: { title: P.name, description, card: "summary" },
  robots: { index: true, follow: true },
  other: { "theme-color": "#07090f" },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: P.name,
  jobTitle: P.headline,
  url: P.siteUrl,
  ...(P.photo ? { image: `${P.siteUrl.replace(/\/$/, "")}/${P.photo}` } : {}),
  sameAs: [P.links.github, P.links.linkedin],
  alumniOf: P.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
  knowsAbout: [...new Set(Object.values(P.skills).flat())],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <div className="backdrop" aria-hidden />
        <div className="relative z-10">{children}</div>
        <Nav />
      </body>
    </html>
  );
}
