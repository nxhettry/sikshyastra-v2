"use client";

import { useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MessageCircle, Phone } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONTACT, INSTITUTION_TYPES } from "./content";
import { buildDemoMessage, demoRequestSchema, type DemoRequest } from "./demoSchema";
import { Container, Eyebrow } from "./primitives";

const FIELD_CLASS = "h-11 rounded-xl border-[#DCE3F1] bg-white text-[#061433]";

const TEXT_FIELDS: { name: Exclude<keyof DemoRequest, "type">; label: string; placeholder: string; inputMode?: "tel" | "numeric" }[] = [
  { name: "name", label: "Your name", placeholder: "Full name" },
  { name: "phone", label: "Phone", placeholder: "98XXXXXXXX", inputMode: "tel" },
  { name: "school", label: "School or college name", placeholder: "e.g. Shree Janata Secondary School" },
  { name: "city", label: "City", placeholder: "e.g. Pokhara" },
  { name: "students", label: "Number of students (optional)", placeholder: "e.g. 800", inputMode: "numeric" },
];

function DemoForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DemoRequest>({
    resolver: zodResolver(demoRequestSchema),
    defaultValues: { type: INSTITUTION_TYPES[0] },
  });

  const onSubmit = useCallback((values: DemoRequest) => {
    const text = encodeURIComponent(buildDemoMessage(values));
    window.open(`https://wa.me/${CONTACT.whatsapp}?text=${text}`, "_blank", "noopener,noreferrer");
  }, []);

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="grid gap-4 rounded-3xl bg-white p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] sm:grid-cols-2 sm:p-8"
    >
      {TEXT_FIELDS.map((field) => (
        <div key={field.name} className={field.name === "school" ? "grid gap-1.5 sm:col-span-2" : "grid gap-1.5"}>
          <Label htmlFor={`demo-${field.name}`} className="text-[#1F2A44]">
            {field.label}
          </Label>
          <Input
            id={`demo-${field.name}`}
            placeholder={field.placeholder}
            inputMode={field.inputMode}
            aria-invalid={Boolean(errors[field.name])}
            className={FIELD_CLASS}
            {...register(field.name)}
          />
          {errors[field.name] && <p className="text-xs text-rose-600">{errors[field.name]?.message}</p>}
        </div>
      ))}
      <div className="grid gap-1.5">
        <Label htmlFor="demo-type" className="text-[#1F2A44]">
          Type
        </Label>
        <select
          id="demo-type"
          className="h-11 rounded-xl border border-[#DCE3F1] bg-white px-3 text-sm text-[#061433] outline-none focus-visible:ring-[3px] focus-visible:ring-[#2563EB]/40"
          {...register("type")}
        >
          {INSTITUTION_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>
      <button
        type="submit"
        className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#02367B] text-sm font-semibold text-white transition hover:bg-[#0A47A0] sm:col-span-2"
      >
        <MessageCircle className="size-4" /> Request my free demo on WhatsApp
      </button>
      <p className="text-center text-xs text-[#7A8599] sm:col-span-2">
        Opens WhatsApp with your details filled in. Prefer to talk?{" "}
        <a href={`tel:${CONTACT.primaryPhone}`} className="font-semibold text-[#02367B]">
          Call {CONTACT.primaryPhone}
        </a>
      </p>
    </form>
  );
}

export function DemoSection() {
  return (
    <section id="demo" className="relative scroll-mt-20 overflow-hidden bg-[#02367B] py-24">
      <div className="landing-grid-dark pointer-events-none absolute inset-0" aria-hidden />
      <Container className="relative grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div>
          <Eyebrow tone="dark">Free demo</Eyebrow>
          <h2 className="mt-3 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] text-white sm:text-5xl">
            See it running with <span className="text-[#8FB2FF]">your own school</span>.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[#C9D6F2]">
            Tell us about your school. We will show you Sikshyastra with your classes, fee structure and calendar, and
            walk your team through it.
          </p>
          <ul className="mt-8 grid gap-2 font-mono text-sm sm:grid-cols-2">
            {CONTACT.phones.map((phone) => (
              <li key={phone}>
                <a
                  href={`tel:${phone}`}
                  className="flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-white transition hover:bg-white/20"
                >
                  <Phone className="size-3.5" /> {phone}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <DemoForm />
      </Container>
    </section>
  );
}
