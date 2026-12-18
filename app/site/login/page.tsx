import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { SchoolAddressForm } from "@/components/landing/SchoolAddressForm";
import { env } from "@/lib/server/core/env";

export const metadata: Metadata = { title: { absolute: "Sign in · Sikshyastra" } };

async function AddressForm() {
  // Read at request time: one image serves every domain (staging, production).
  await connection();
  const { APP_DOMAIN, APP_PROTOCOL } = env();
  return <SchoolAddressForm appDomain={APP_DOMAIN} protocol={APP_PROTOCOL} />;
}

export default function SiteLoginPage() {
  return (
    <main className="landing-grid flex min-h-dvh items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-[#E3E8F2] bg-white p-8 shadow-sm">
        <Link href="/" className="inline-flex items-center gap-2">
          <Image src="/logo.png" alt="" width={36} height={36} />
          <span className="text-lg font-semibold tracking-[-0.02em] text-[#02367B]">Sikshyastra</span>
        </Link>
        <h1 className="mt-8 text-2xl font-semibold tracking-[-0.03em] text-[#061433]">Sign in to your school</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#5B6782]">
          Each school has its own Sikshyastra address. Enter yours to continue.
        </p>
        <Suspense>
          <AddressForm />
        </Suspense>
      </div>
    </main>
  );
}
