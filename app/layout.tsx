import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { PlayerProvider } from "@/features/player/context/player-context";
import { PlayerWrapper } from "@/components/player-wrapper";
import { Navbar } from "@/components/navbar";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { AdminProvider } from "@/features/admin/context/admin-context";

import { getSessionUser } from "@/lib/server/auth";


export const metadata: Metadata = {
  title: "Thrumaforge",
  description: "Track and play your high-fidelity music collection",
  icons: {
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "Music",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#0d0907",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  const canBeAdmin = !!user?.isAdmin;

  return (
    <html
      lang="en"
      className="font-sans h-full antialiased"
      suppressHydrationWarning
    >
      <body 
        className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-300 overflow-x-hidden"
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <NuqsAdapter>
            <AdminProvider canBeAdmin={canBeAdmin}>
            <PlayerProvider>
              <Suspense fallback={<div className="h-16 border-b bg-card/50" />}>
                <Navbar />
              </Suspense>
              <main className="flex-1 flex flex-col pb-24">
                {children}
              </main>
              <Suspense fallback={null}>
                <PlayerWrapper />
              </Suspense>
            </PlayerProvider>
            </AdminProvider>
          </NuqsAdapter>
        </ThemeProvider>
      </body>
    </html>
  );
}
