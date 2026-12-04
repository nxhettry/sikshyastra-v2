"use client";

import { memo, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Menu, Phone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONTACT, NAV_LINKS } from "./content";
import { Container } from "./primitives";

function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setScrolled(window.scrollY > threshold));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [threshold]);
  return scrolled;
}

export const LandingNav = memo(function LandingNav() {
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  const close = useCallback(() => setOpen(false), []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,box-shadow] duration-300",
        scrolled || open ? "bg-white/90 shadow-[0_1px_0_#E3E9F4] backdrop-blur-md" : "bg-transparent"
      )}
    >
      <Container className="flex h-16 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2.5" onClick={close}>
          <Image src="/logo.png" alt="" width={36} height={36} className="rounded-lg" priority />
          <span className="text-lg font-semibold tracking-[-0.02em] text-[#061433]">Sikshyastra</span>
        </a>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} className="text-sm font-medium text-[#3A4766] transition hover:text-[#02367B]">
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href={`tel:${CONTACT.primaryPhone}`}
            className="flex items-center gap-1.5 font-mono text-sm text-[#3A4766] hover:text-[#02367B]"
          >
            <Phone className="size-3.5" />
            {CONTACT.primaryPhone}
          </a>
          <Link href="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-[#02367B] hover:bg-[#EEF3FD]">
            Log in
          </Link>
          <a
            href="#demo"
            className="rounded-full bg-[#02367B] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0A47A0]"
          >
            Book a free demo
          </a>
        </div>

        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls="landing-mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          className="grid size-10 place-items-center rounded-full text-[#061433] hover:bg-[#EEF3FD] md:hidden"
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </Container>

      {open && (
        <div id="landing-mobile-menu" className="border-t border-[#E3E9F4] bg-white md:hidden">
          <Container className="flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={close}
                className="rounded-lg px-3 py-2.5 text-base font-medium text-[#1F2A44] hover:bg-[#F5F7FB]"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link
                href="/login"
                className="rounded-full border border-[#C9D5EC] py-2.5 text-center text-sm font-semibold text-[#02367B]"
              >
                Log in
              </Link>
              <a
                href="#demo"
                onClick={close}
                className="rounded-full bg-[#02367B] py-2.5 text-center text-sm font-semibold text-white"
              >
                Book a demo
              </a>
            </div>
          </Container>
        </div>
      )}
    </header>
  );
});
