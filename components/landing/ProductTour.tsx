"use client";

import { useCallback, useMemo, useState, type KeyboardEvent } from "react";
import { cn } from "./cn";
import { TOUR_TABS, type TourTabId } from "./content";
import { Container, SectionHeading } from "./primitives";
import { TourPreview } from "./TourPreviews";

export function ProductTour() {
  const [active, setActive] = useState<TourTabId>(TOUR_TABS[0].id);
  const activeTab = useMemo(() => TOUR_TABS.find((tab) => tab.id === active) ?? TOUR_TABS[0], [active]);

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const index = TOUR_TABS.findIndex((tab) => tab.id === active);
      const step = event.key === "ArrowRight" ? 1 : -1;
      const next = (TOUR_TABS[(index + step + TOUR_TABS.length) % TOUR_TABS.length] ?? TOUR_TABS[0]).id;
      setActive(next);
      document.getElementById(`tour-tab-${next}`)?.focus();
    },
    [active]
  );

  return (
    <section id="product" className="scroll-mt-20 bg-[#F5F7FB] py-24">
      <Container>
        <SectionHeading
          eyebrow="Product tour"
          title="One system, from the classroom to the balance sheet."
          description="Click through the five parts of Sikshyastra. Every one of them reads and writes the same live data."
        />

        <div
          role="tablist"
          aria-label="Product areas"
          onKeyDown={onKeyDown}
          className="mt-10 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]"
        >
          {TOUR_TABS.map((tab) => {
            const selected = tab.id === active;
            return (
              <button
                key={tab.id}
                id={`tour-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="tour-panel"
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(tab.id)}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition",
                  selected
                    ? "bg-[#02367B] text-white shadow-[0_8px_20px_-10px_rgba(2,54,123,0.9)]"
                    : "bg-white text-[#3A4766] ring-1 ring-[#DCE3F1] hover:text-[#02367B]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          id="tour-panel"
          role="tabpanel"
          aria-labelledby={`tour-tab-${active}`}
          className="mt-8 grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]"
        >
          <div key={active} className="landing-fade">
            <h3 className="text-2xl font-semibold leading-tight tracking-[-0.03em] text-[#061433] sm:text-3xl">
              {activeTab.title}
            </h3>
            <p className="mt-4 text-base leading-relaxed text-[#5B6782]">{activeTab.description}</p>
          </div>
          <div key={`preview-${active}`} className="landing-fade min-w-0">
            <TourPreview id={active} />
          </div>
        </div>
      </Container>
    </section>
  );
}
