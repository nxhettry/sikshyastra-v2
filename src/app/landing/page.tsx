import { LandingNav } from "@/components/landing/LandingNav";
import { Hero } from "@/components/landing/Hero";
import { FactsStrip } from "@/components/landing/FactsStrip";
import { ProductTour } from "@/components/landing/ProductTour";
import {
  Audiences,
  Comparison,
  Differentiators,
  HowItWorks,
  ModulesGrid,
} from "@/components/landing/FeatureSections";
import { About, Faq, LandingFooter } from "@/components/landing/CompanySections";
import { DemoSection } from "@/components/landing/DemoSection";

export default function LandingPage() {
  return (
    <>
      <LandingNav />
      <main>
        <Hero />
        <FactsStrip />
        <ProductTour />
        <Differentiators />
        <ModulesGrid />
        <Comparison />
        <HowItWorks />
        <Audiences />
        <About />
        <Faq />
        <DemoSection />
      </main>
      <LandingFooter />
    </>
  );
}
