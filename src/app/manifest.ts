import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lead Forge — Lead Intelligence & Scraper Console",
    short_name: "Lead Forge",
    description: "Data-first niche-agnostic lead discovery, enrichment, and outreach CRM.",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
