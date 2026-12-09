import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Veltrixtoken",
    short_name: "Veltrix",
    description: "A mobile-first token wallet: choose a package, submit your payment proof and track every request.",
    start_url: "/",
    display: "standalone",
    background_color: "#121212",
    theme_color: "#B5121B",
    orientation: "portrait-primary",
    icons: [
      { src: "/icons/icon-192.svg", sizes: "192x192", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-512.svg", sizes: "512x512", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
