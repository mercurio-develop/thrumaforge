import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { PlayerProvider } from "@/features/player/context/player-context";
import { PlayerWrapper } from "@/components/player-wrapper";
import { Navbar } from "@/components/navbar";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { AdminProvider } from "@/features/admin/context/admin-context";

import { getSessionUser } from "@/lib/server/auth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});


export const metadata: Metadata = {
  title: "Thrumaforge",
  description: "Track and play your high-fidelity music collection",
};

export const viewport: Viewport = {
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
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
