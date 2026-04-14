import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { PlayerProvider } from "@/features/player/context/player-context";
import { PlayerWrapper } from "@/components/player-wrapper";
import { Navbar } from "@/components/navbar";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { AdminProvider } from "@/features/admin/context/admin-context";
import { UserWrapper } from "@/features/user/components/user-wrapper";
import { PatronWrapper } from "@/components/patron-wrapper";
import { getCurrentUser } from "@/features/user/actions/get-current-user";
import { LanguageProvider } from "@/lib/i18n";
import { cookies } from "next/headers";
import { LOCALE_COOKIE_NAME } from "@/lib/session";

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale = localeCookie === "es" ? "es" : "en";

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body 
        className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-300"
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <LanguageProvider initialLocale={initialLocale}>
            <NuqsAdapter>
              <AdminProvider>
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
                <UserWrapper initialUser={user} />
                <PatronWrapper />
                </PlayerProvider>

              </AdminProvider>
            </NuqsAdapter>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
