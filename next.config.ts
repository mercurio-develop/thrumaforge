import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["better-sqlite3"],
  images: {
    qualities: [50, 60, 75],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
      {
        protocol: "http",
        hostname: "**",
      },
    ],
  },
  // Allow tunnel domains to access the dev server (RSC re-renders, API routes)
  allowedDevOrigins: [
    "*.lhr.life",
    "*.ngrok.io",
    "*.ngrok-free.app",
    "*.ngrok-free.dev",
    "*.bore.pub",
    "*.serveo.net",
    "*.pinggy.io",
    "*.trycloudflare.com",
  ],
};

export default nextConfig;
