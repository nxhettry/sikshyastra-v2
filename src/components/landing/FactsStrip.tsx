import { FACTS, MARQUEE_ITEMS } from "./content";
import { Container } from "./primitives";

function Marquee() {
  return (
    <div className="landing-marquee-mask relative overflow-hidden border-y border-[#E3E9F4] bg-white py-4">
      <div className="landing-marquee flex w-max gap-3">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex gap-3" aria-hidden={copy === 1}>
            {MARQUEE_ITEMS.map((item) => (
              <li
                key={item}
                className="whitespace-nowrap rounded-full border border-[#E3E9F4] bg-[#F5F7FB] px-4 py-1.5 text-sm font-medium text-[#3A4766]"
              >
                {item}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

export function FactsStrip() {
  return (
    <section aria-label="At a glance">
      <Marquee />
      <Container className="grid grid-cols-2 gap-px overflow-hidden py-14 lg:grid-cols-4">
        {FACTS.map((fact) => (
          <div key={fact.label} className="px-2 py-4 sm:px-6">
            <p className="text-3xl font-semibold tracking-[-0.04em] text-[#02367B] sm:text-4xl">{fact.value}</p>
            <p className="mt-2 text-sm leading-snug text-[#5B6782]">{fact.label}</p>
          </div>
        ))}
      </Container>
    </section>
  );
}
