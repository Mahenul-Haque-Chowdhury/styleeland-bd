import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stylee Land",
    short_name: "Stylee Land",
    description: "Direct-order menswear storefront for Bangladesh. Cash on delivery, nationwide.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f5fa",
    theme_color: "#2e1a47",
    icons: [
      { src: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { src: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
