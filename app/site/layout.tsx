import type { Metadata } from "next";
import { Anek_Devanagari } from "next/font/google";
import { connection } from "next/server";
import { Suspense } from "react";
import { env } from "@/lib/server/core/env";
import "./tailwind.css";
import "./landing.css";

const anekDevanagari = Anek_Devanagari({
  variable: "--font-anek",
  subsets: ["devanagari", "latin"],
  weight: ["500", "600"],
});

const TITLE = "Sikshyastra · School management system for Nepal";
const DESCRIPTION =
  "Attendance, fees, exams, accounting, library, transport and payroll in one system, with apps for teachers and parents. Built in Nepal by Kree Multipurpose.";

export async function generateMetadata(): Promise<Metadata> {
  // Request time, so one image serves every domain.
  await connection();
  const { APP_PROTOCOL, APP_DOMAIN } = env();
  const url = `${APP_PROTOCOL}://${APP_DOMAIN}`;
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    metadataBase: new URL(url),
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: "Sikshyastra",
      url,
      title: TITLE,
      description: DESCRIPTION,
      images: [{ url: "/logo.png", width: 500, height: 500, alt: "Sikshyastra" }],
    },
    twitter: { card: "summary", title: TITLE, description: DESCRIPTION, images: ["/logo.png"] },
  };
}

/** Opts the site into request-time metadata (the domain) while its content stays prerendered. */
async function RequestTimeMarker() {
  await connection();
  return null;
}

export default function SiteLayout({ children }: LayoutProps<"/site">) {
  return (
    <div className={`${anekDevanagari.variable} landing-root min-h-dvh bg-white font-sans text-[#061433]`}>
      {children}
      <Suspense>
        <RequestTimeMarker />
      </Suspense>
    </div>
  );
}
