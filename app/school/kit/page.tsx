import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KitShowcase } from "@/components/kit/KitShowcase";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

/** The UI kit on sample data, for development only. */
export default function KitPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <KitShowcase />;
}
