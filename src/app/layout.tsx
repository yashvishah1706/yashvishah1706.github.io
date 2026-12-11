import Navbar from "@/components/navbar";
import Twin from "@/components/twin";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { FlickeringGrid } from "@/components/magicui/flickering-grid";
import { P } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

const description = `${P.name}: ${P.headline}. ${P.pitch.split(".")[0]}.`;

export const metadata: Metadata = {
  metadataBase: new URL(P.siteUrl),
  title: { default: `${P.name} | ${P.headline}`, template: `%s | ${P.name}` },
  description,
  openGraph: { title: P.name, description, url: P.siteUrl, siteName: P.name, locale: "en_US", type: "website" },
  twitter: { title: P.name, description, card: "summary" },
  robots: { index: true, follow: true },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: P.name,
  jobTitle: P.headline,
  url: P.siteUrl,
  sameAs: [P.links.github, P.links.linkedin],
  alumniOf: P.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.school })),
  knowsAbout: [...new Set(Object.values(P.skills).flat())],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={cn(
          "min-h-screen bg-background font-sans antialiased relative",
          GeistSans.variable,
          GeistMono.variable
        )}
      >
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <TooltipProvider delayDuration={0}>
            <div className="absolute inset-x-0 top-0 h-[140px] overflow-hidden z-0" aria-hidden>
              <FlickeringGrid
                className="h-full w-full"
                color="rgb(99, 102, 241)"
                maxOpacity={0.25}
                squareSize={2}
                gridGap={2}
                style={{
                  maskImage: "linear-gradient(to bottom, black, transparent)",
                  WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
                }}
              />
            </div>
            <div className="relative z-10 max-w-6xl mx-auto py-12 pb-36 sm:py-20 px-6 lg:px-10">{children}</div>
            <Navbar />
            <Twin />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
