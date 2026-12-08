import type { MetadataRoute } from "next";

// Installs as a home-screen app ("Premed") on phones.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Premed HQ",
    short_name: "Premed",
    description: "Experiences, hours, reflections, programs and deadlines.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d1110",
    theme_color: "#0d1110",
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
