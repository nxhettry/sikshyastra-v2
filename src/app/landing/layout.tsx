import type { Metadata } from "next";
import { Anek_Devanagari } from "next/font/google";
import "./landing.css";

const anekDevanagari = Anek_Devanagari({
  variable: "--font-anek",
  subsets: ["devanagari", "latin"],
  weight: ["500", "600"],
});

const TITLE = "Sikshyastra · School management system for Nepal";
const DESCRIPTION =
  "Attendance, fees, exams, accounting, library, transport and payroll in one system, with apps for teachers and parents. Built in Nepal by Kree Multipurpose.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "https://sikshyastra.kree.com.np" },
  openGraph: {
    type: "website",
    siteName: "Sikshyastra",
    url: "https://sikshyastra.kree.com.np",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/logo.png", width: 500, height: 500, alt: "Sikshyastra" }],
  },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION, images: ["/logo.png"] },
};

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${anekDevanagari.variable} landing-root min-h-dvh bg-white font-sans text-[#061433]`}>
      {children}
    </div>
  );
}
