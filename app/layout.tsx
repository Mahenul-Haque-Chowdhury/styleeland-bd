import type { Metadata } from "next";
import { Suspense } from "react";
import { Fraunces, Manrope, Hind_Siliguri } from "next/font/google";
import { ScrollRevealInit } from "@/components/ScrollRevealInit";
import { RouteProgress } from "@/components/RouteProgress";
import { Analytics } from "@/components/Analytics";
import { MetaPixel } from "@/components/MetaPixel";
import "./globals.css";

// Display: Fraunces, a soft high-contrast serif (optical-size axis on).
// Body: Manrope, a clean geometric sans.
const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  variable: "--font-fraunces",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
});

// Bangla: Hind Siliguri, used for the bilingual admin labels.
const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-bangla",
});

const siteUrl = "https://styleeland.com";
// TODO(styleeland): review title, description and /og.jpg placeholder for the final brand copy.
const title = "Stylee Land: Menswear, Cash on Delivery";
const description =
  "Direct-order menswear storefront for Bangladesh. Heavyweight tees, polos, joggers, denim, cash on delivery, nationwide.";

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
    <html lang="en" className={`${fraunces.variable} ${manrope.variable} ${hindSiliguri.variable}`}>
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
