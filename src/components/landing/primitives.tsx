import { cn } from "@/lib/utils";

export function Container({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 sm:px-6", className)}>{children}</div>;
}

export function Eyebrow({ children, tone = "light" }: { children: React.ReactNode; tone?: "light" | "dark" }) {
  return (
    <p
      className={cn(
        "font-mono text-xs font-medium uppercase tracking-[0.18em]",
        tone === "light" ? "text-[#2563EB]" : "text-[#8FB2FF]"
      )}
    >
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = "light",
  align = "left",
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  tone?: "light" | "dark";
  align?: "left" | "center";
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      <Eyebrow tone={tone}>{eyebrow}</Eyebrow>
      <h2
        className={cn(
          "mt-3 text-3xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-4xl",
          tone === "light" ? "text-[#061433]" : "text-white"
        )}
      >
        {title}
      </h2>
      {description && (
        <p className={cn("mt-4 text-base leading-relaxed", tone === "light" ? "text-[#5B6782]" : "text-[#AFC0E3]")}>
          {description}
        </p>
      )}
    </div>
  );
}

export function WindowFrame({
  url,
  className,
  children,
}: {
  url: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-[#DCE3F1] bg-white shadow-[0_30px_80px_-30px_rgba(2,54,123,0.45)]",
        className
      )}
    >
      <div className="flex items-center gap-2 border-b border-[#E8EDF6] bg-[#F8FAFD] px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-[#FF6B5E]" />
        <span className="size-2.5 rounded-full bg-[#FFBD2E]" />
        <span className="size-2.5 rounded-full bg-[#28C840]" />
        <span className="ml-3 truncate rounded-md bg-white px-3 py-0.5 font-mono text-[11px] text-[#7A8599] ring-1 ring-[#E8EDF6]">
          {url}
        </span>
      </div>
      {children}
    </div>
  );
}

export function PhoneFrame({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        "mx-auto w-[260px] rounded-[2.2rem] border-[7px] border-[#0B1A3A] bg-[#F5F7FB] p-3 shadow-[0_30px_60px_-25px_rgba(2,54,123,0.55)]",
        className
      )}
    >
      <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-[#0B1A3A]/80" />
      {children}
    </div>
  );
}

export function PrimaryLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-[#02367B] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-10px_rgba(2,54,123,0.8)] transition hover:bg-[#0A47A0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]",
        className
      )}
    >
      {children}
    </a>
  );
}

export function SecondaryLink({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full border border-[#C9D5EC] bg-white px-6 py-3 text-sm font-semibold text-[#02367B] transition hover:border-[#02367B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB]",
        className
      )}
    >
      {children}
    </a>
  );
}
