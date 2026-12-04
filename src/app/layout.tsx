import { SchoolAccessGate } from "@/components/shared/SchoolAccessGate";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { QueryClientWrapper } from "@/context/queryClientProvider";
import { AuthProvider } from "@/context/AuthContext";
import { AcademicYearProvider } from "@/context/AcademicYearContext";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sikshyastra - Teacher Dashboard",
  description: "Modern teacher management application",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Sikshyastra",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: "Sikshyastra",
    title: "Sikshyastra - Education Management System",
    description: "Modern teacher management application",
  },
  twitter: {
    card: "summary",
    title: "Sikshyastra - Education Management System",
    description: "Modern teacher management application",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="application-name" content="Sikshyastra" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Sikshyastra" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#02367b" />
        <link rel="apple-touch-icon" sizes="192x192" href="/icon-192x192.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem={false}
          disableTransitionOnChange={false}
        >
          <QueryClientWrapper>
            <SchoolAccessGate>
              <AuthProvider>
                <AcademicYearProvider>
                  <ServiceWorkerRegister />
                  <Toaster position="top-center" />
                  {children}
                </AcademicYearProvider>
              </AuthProvider>
            </SchoolAccessGate>
          </QueryClientWrapper>
        </ThemeProvider>
      </body>
    </html>
  );
}
