import { Check, Minus } from "lucide-react";
import { AUDIENCES, COMPARISON, DIFFERENTIATORS, MODULES, STEPS, type Highlight } from "./content";
import { Container, SectionHeading } from "./primitives";

function IconCard({ item, tone = "light" }: { item: Highlight; tone?: "light" | "dark" }) {
  const Icon = item.icon;
  return (
    <div
      className={
        tone === "light"
          ? "group rounded-2xl border border-[#E3E9F4] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#BFD0EE] hover:shadow-[0_20px_40px_-25px_rgba(2,54,123,0.5)]"
          : "rounded-2xl border border-white/10 bg-white/[0.04] p-6"
      }
    >
      <span
        className={
          tone === "light"
            ? "grid size-10 place-items-center rounded-xl bg-[#EEF3FD] text-[#02367B] transition group-hover:bg-[#02367B] group-hover:text-white"
            : "grid size-11 place-items-center rounded-xl bg-[#2563EB]/20 text-[#8FB2FF]"
        }
      >
        <Icon className="size-5" />
      </span>
      <h3 className={tone === "light" ? "mt-4 font-semibold text-[#061433]" : "mt-5 text-lg font-semibold text-white"}>
        {item.title}
      </h3>
      <p className={tone === "light" ? "mt-1.5 text-sm leading-relaxed text-[#5B6782]" : "mt-2 text-sm leading-relaxed text-[#AFC0E3]"}>
        {item.description}
      </p>
    </div>
  );
}

export function Differentiators() {
  return (
    <section className="relative overflow-hidden bg-[#061433] py-24">
      <div
        className="pointer-events-none absolute -left-40 top-0 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.35),transparent)]"
        aria-hidden
      />
      <Container className="relative">
        <SectionHeading
          tone="dark"
          eyebrow="Why it's different"
          title="Made for how Nepali schools actually run."
          description="Bikram Sambat calendars, fingerprint machines at the gate, fee rules that change by class and an auditor at year end. Sikshyastra was built around all of it."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {DIFFERENTIATORS.map((item) => (
            <IconCard key={item.title} item={item} tone="dark" />
          ))}
        </div>
      </Container>
    </section>
  );
}

export function ModulesGrid() {
  return (
    <section id="modules" className="scroll-mt-20 py-24">
      <Container>
        <SectionHeading
          eyebrow="Modules"
          title="Everything a school office does, in one place."
          description="Turn on the modules you need. They all share the same students, staff and calendar, so nothing is typed twice."
        />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.map((item) => (
            <IconCard key={item.title} item={item} />
          ))}
        </div>
      </Container>
    </section>
  );
}

export function Comparison() {
  return (
    <section className="bg-[#F5F7FB] py-24">
      <Container>
        <SectionHeading
          eyebrow="Compare"
          title="Registers record the day. Sikshyastra runs it."
          align="center"
        />
        <div className="mt-12 overflow-hidden rounded-2xl border border-[#E3E9F4] bg-white">
          <div className="hidden grid-cols-[0.7fr_1.2fr_1fr] bg-[#F8FAFD] px-6 py-3 text-xs font-semibold uppercase tracking-wide text-[#7A8599] md:grid">
            <span>Topic</span>
            <span className="text-[#02367B]">Sikshyastra</span>
            <span>Registers &amp; Excel</span>
          </div>
          {COMPARISON.map((row) => (
            <div
              key={row.topic}
              className="grid gap-3 border-t border-[#EEF2F8] px-6 py-5 first:border-0 md:grid-cols-[0.7fr_1.2fr_1fr] md:gap-6 md:first:border-t"
            >
              <p className="font-semibold text-[#061433]">{row.topic}</p>
              <p className="flex gap-2.5 text-sm text-[#1F2A44]">
                <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" strokeWidth={3} />
                {row.us}
              </p>
              <p className="flex gap-2.5 text-sm text-[#7A8599]">
                <Minus className="mt-0.5 size-4 shrink-0 text-[#B4BED2]" strokeWidth={3} />
                {row.them}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 py-24">
      <Container>
        <SectionHeading
          eyebrow="How it works"
          title="We set it up. We look after it."
          description="No complicated setup on your side. We move your school onto Sikshyastra and stay with you after."
        />
        <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative rounded-2xl border border-[#E3E9F4] bg-white p-6">
              <span className="font-mono text-sm font-semibold text-[#2563EB]">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 font-semibold text-[#061433]">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5B6782]">{step.description}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

export function Audiences() {
  return (
    <section className="pb-24">
      <Container>
        <SectionHeading eyebrow="Who it's for" title="From a single campus to a group of schools." />
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {AUDIENCES.map((item) => (
            <IconCard key={item.title} item={item} />
          ))}
        </div>
      </Container>
    </section>
  );
}
