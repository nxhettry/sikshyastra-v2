"use client";

import { memo, useEffect, useState } from "react";

const ROTATE_MS = 3200;

export const RotatingTagline = memo(function RotatingTagline({ lines }: { lines: readonly string[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % lines.length), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [lines.length]);

  return (
    <p className="relative h-8 overflow-hidden font-[family-name:var(--font-anek)] text-lg font-medium text-[#02367B] sm:text-xl" aria-live="polite">
      <span key={index} className="landing-tagline absolute inset-0">
        {lines[index]}
      </span>
    </p>
  );
});
