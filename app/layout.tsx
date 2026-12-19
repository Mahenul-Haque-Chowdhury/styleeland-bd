import type { Metadata } from "next";
import { Suspense } from "react";
import { Barlow_Condensed, Manrope, Hind_Siliguri } from "next/font/google";
import { ScrollRevealInit } from "@/components/ScrollRevealInit";
import { RouteProgress } from "@/components/RouteProgress";
import { Analytics } from "@/components/Analytics";
import { MetaPixel } from "@/components/MetaPixel";
import "./globals.css";

// Display: Barlow Condensed, for bold retail headings.
// Body: Manrope, a clean geometric sans.
const barlow = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-barlow",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
});

// Bangla: Hind Siliguri. Latin text uses Manrope, so only the Bangla files are
// preloaded. Each extra weight or subset here is one more request per new
// visitor against the Vercel Hobby limit.
const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "600"],
  variable: "--font-bangla",
});

const siteUrl = "https://styleeland.com";
const title = "Stylee Land BD: Elegance, Hung With Care";
const description =
  "Women's fashion first, with picks for men, kids and home, from Gazipur since 2018. Cash on delivery all over Bangladesh.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: "%s | Stylee Land",
  },
  description,
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title,
    description,
    url: siteUrl,
    siteName: "Stylee Land",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Stylee Land" }],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: ["/og.jpg"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${barlow.variable} ${manrope.variable} ${hindSiliguri.variable}`}>
      <body suppressHydrationWarning>
        <Suspense fallback={null}>
          <RouteProgress />
          <Analytics gaId={process.env.GA_MEASUREMENT_ID} />
          <MetaPixel pixelId={process.env.META_PIXEL_ID} />
        </Suspense>
        <ScrollRevealInit />
        {children}
      </body>
    </html>
  );
}
