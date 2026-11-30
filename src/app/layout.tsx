import type { Metadata, Viewport } from "next";
import { DM_Sans, IBM_Plex_Mono } from "next/font/google";
import { AdvisorLauncher } from "@/components/advisor/AdvisorLauncher";
import { CinematicBackdrop } from "@/components/shell/CinematicBackdrop";
import { NewsTicker } from "@/components/shell/NewsTicker";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { brand } from "@/content/brand";
import "./globals.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-plex-mono",
  display: "swap",
});

const indexable = process.env.SITE_INDEXABLE === "true";

export const metadata: Metadata = {
  metadataBase: process.env.SITE_URL ? new URL(process.env.SITE_URL) : undefined,
  title: {
    default: `${brand.name} | ${brand.headline.lead} ${brand.headline.accent}`,
    template: `%s | ${brand.name}`,
  },
  description: brand.metaDescription,
  robots: indexable ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#080f1d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} ${plexMono.variable}`}>
      <body className="min-h-dvh bg-midnight text-ivory antialiased">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <CinematicBackdrop />
        <div className="relative z-10 flex min-h-dvh flex-col">
          {/* The news ticker is always the topmost element, above the header. */}
          <div className="sticky top-0 z-40">
            <NewsTicker />
            <SiteHeader />
          </div>
          <main id="main" className="relative flex flex-1 flex-col">
            {children}
          </main>
        </div>
        <AdvisorLauncher />
      </body>
    </html>
  );
}
