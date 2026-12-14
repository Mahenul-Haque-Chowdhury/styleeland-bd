import type { Metadata } from "next";
import { Suspense } from "react";
import { Big_Shoulders, Archivo } from "next/font/google";
import { ScrollRevealInit } from "@/components/ScrollRevealInit";
import { RouteProgress } from "@/components/RouteProgress";
import { Analytics } from "@/components/Analytics";
import { MetaPixel } from "@/components/MetaPixel";
import "./globals.css";

// `adjustFontFallback: false` is intentional: Next's precalculated metrics
// table still keys this family as "Big Shoulders Display" (its old Google Fonts
// name), so the auto fallback-metric lookup misses and logs a harmless
// "Failed to find font override values for font `Big Shoulders`" build warning.
// Opting out of the adjustment silences the behavior; the warning itself is
// emitted before the flag is checked and can't be suppressed from here.
const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  weight: ["600", "800"],
  variable: "--font-big-shoulders",
  adjustFontFallback: false,
});

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-archivo",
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
    <html lang="en">
      <body className={`${bigShoulders.variable} ${archivo.variable}`} suppressHydrationWarning>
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
