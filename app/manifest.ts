import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Manon Theobald Beritt",
    short_name: "Beritt",
    description: "Termine fürs Bereiten planen",
    lang: "de",
    start_url: "/kalender",
    scope: "/",
    display: "standalone",
    background_color: "#f6f2ea",
    theme_color: "#2f5d50",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/512?maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
