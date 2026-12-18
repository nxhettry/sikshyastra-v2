import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Plus } from "lucide-react";
import { CONTACT, FAQS, NAV_LINKS } from "./content";
import { CurrentYear } from "./CurrentYear";
import { Container, SectionHeading } from "./primitives";

const COMPANY_FACTS = [
  { label: "Company", value: CONTACT.company },
  { label: "Registration", value: "VAT registered" },
  { label: "Based in", value: "Nepal" },
  { label: "Products", value: "Sikshyastra · Restrofuel · RatoKhata" },
] as const;

export function About() {
  return (
    <section id="about" className="scroll-mt-20 bg-[#F5F7FB] py-24">
      <Container className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <SectionHeading eyebrow="About us" title="Made in Nepal by Kree Multipurpose." />
          <div className="mt-5 space-y-4 text-base leading-relaxed text-[#4A5672]">
            <p>
              Sikshyastra is built and supported by {CONTACT.company}, a VAT-registered software company in Nepal. We
              build software for the way Nepali institutions actually work: the BS calendar, changing fee structures,
              patchy internet and principals who want the numbers on their phone.
            </p>
            <p>
              We also make{" "}
              <a href={CONTACT.siblingProduct.url} className="font-semibold text-[#02367B] underline-offset-4 hover:underline">
                {CONTACT.siblingProduct.name}
              </a>
              , the offline-first restaurant system, and RatoKhata, cloud accounting for Nepali businesses.
            </p>
          </div>
        </div>
        <dl className="overflow-hidden rounded-2xl border border-[#E3E9F4] bg-white">
          {COMPANY_FACTS.map((fact) => (
            <div key={fact.label} className="grid grid-cols-[120px_1fr] gap-4 border-t border-[#EEF2F8] px-6 py-4 first:border-0">
              <dt className="text-sm text-[#7A8599]">{fact.label}</dt>
              <dd className="text-sm font-semibold text-[#061433]">{fact.value}</dd>
            </div>
          ))}
          <a
            href={CONTACT.companyUrl}
            className="flex items-center justify-between bg-[#02367B] px-6 py-4 text-sm font-semibold text-white hover:bg-[#0A47A0]"
          >
            Visit kree.com.np <ArrowUpRight className="size-4" />
          </a>
        </dl>
      </Container>
    </section>
  );
}

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 py-24">
      <Container className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading
          eyebrow="FAQ"
          title="Questions principals ask us."
          description="Something else on your mind? Call us and talk to the team that builds it."
        />
        <div className="divide-y divide-[#E3E9F4] rounded-2xl border border-[#E3E9F4] bg-white">
          {FAQS.map((faq) => (
            <details key={faq.question} className="group px-6 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-[#061433]">
                {faq.question}
                <Plus className="size-4 shrink-0 text-[#02367B] transition-transform group-open:rotate-45" />
              </summary>
              <p className="-mt-1 pb-5 text-sm leading-relaxed text-[#5B6782]">{faq.answer}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="bg-[#061433] pt-16 text-[#AFC0E3]">
      <Container className="grid gap-10 pb-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <Image src="/logo.png" alt="" width={36} height={36} className="rounded-lg" />
            <span className="text-lg font-semibold text-white">Sikshyastra</span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">
            The school management system that connects the office, the classroom and every parent.
          </p>
          <p className="mt-4 text-xs">Developed by {CONTACT.company}</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Product</p>
          <ul className="mt-4 space-y-2 text-sm">
            {NAV_LINKS.slice(0, 3).map((link) => (
              <li key={link.href}>
                <a href={link.href} className="hover:text-white">
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <Link href="/login" className="hover:text-white">
                Log in
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Company</p>
          <ul className="mt-4 space-y-2 text-sm">
            <li>
              <a href={CONTACT.companyUrl} className="hover:text-white">
                About Kree
              </a>
            </li>
            <li>
              <a href={CONTACT.siblingProduct.url} className="hover:text-white">
                {CONTACT.siblingProduct.name}
              </a>
            </li>
            <li>
              <a href="#faq" className="hover:text-white">
                FAQ
              </a>
            </li>
            <li>
              <a href="#demo" className="hover:text-white">
                Contact
              </a>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Talk to us</p>
          <ul className="mt-4 space-y-2 font-mono text-sm">
            {CONTACT.phones.map((phone) => (
              <li key={phone}>
                <a href={`tel:${phone}`} className="hover:text-white">
                  {phone}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-6 text-xs sm:flex-row sm:justify-between">
          <p>© <CurrentYear /> {CONTACT.company}</p>
          <p>VAT registered · Made in Nepal</p>
        </Container>
      </div>
    </footer>
  );
}
