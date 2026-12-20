import type { Metadata } from "next";
import { Geist, Geist_Mono, Noto_Sans_Devanagari } from "next/font/google";

const geistSans = Geist({ subsets: ["latin"], variable: "--font-geist-sans", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Sikshyastra", template: "%s · Sikshyastra" },
  description: "Management system for CTEVT technical schools",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The app is light-only; Mantine reads its colour scheme from this attribute.
    <html lang="en" data-mantine-color-scheme="light" className={`${geistSans.variable} ${geistMono.variable} ${devanagari.variable}`}>
      <body>{children}</body>
    </html>
  );
}
