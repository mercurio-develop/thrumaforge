import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Thrumaforge",
    short_name: "Music",
    description: "Track and play your high-fidelity music collection",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0d0907",
    theme_color: "#0d0907",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
