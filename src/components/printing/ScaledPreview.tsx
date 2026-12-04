"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** Shrinks a print document to fit the preview pane's width without leaving the unscaled layout box behind as dead scroll space. */
export function ScaledPreview({ children, maxScale = 1 }: { children: ReactNode; maxScale?: number }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ scale: 1, width: 0, height: 0 });

  useLayoutEffect(() => {
    const frame = frameRef.current;
    const content = contentRef.current;
    if (!frame || !content) return;
    let raf = 0;
    const measure = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const naturalWidth = content.offsetWidth;
        const naturalHeight = content.offsetHeight;
        if (!naturalWidth) return;
        const scale = Math.min(maxScale, frame.clientWidth / naturalWidth);
        setBox((prev) =>
          prev.scale === scale && prev.width === naturalWidth && prev.height === naturalHeight
            ? prev
            : { scale, width: naturalWidth, height: naturalHeight },
        );
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(content);
    measure();
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [maxScale]);

  return (
    <div ref={frameRef} className="w-full">
      <div
        className="mx-auto overflow-hidden"
        style={{ width: box.width * box.scale || undefined, height: box.height * box.scale || undefined }}
      >
        <div ref={contentRef} className="w-max origin-top-left" style={{ transform: `scale(${box.scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
