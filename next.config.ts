import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: {
    root: __dirname,
  },
  images: { unoptimized: true },
  serverExternalPackages: ["better-sqlite3", "argon2"],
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
