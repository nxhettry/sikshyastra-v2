import { ArrowRight, Check, Fingerprint, PlayCircle } from "lucide-react";
import { NEPALI_TAGLINES, TRUST_CHIPS } from "./content";
import { Container, PrimaryLink, SecondaryLink, WindowFrame } from "./primitives";
import { RotatingTagline } from "./RotatingTagline";
import { TodayBsDate } from "./TodayBsDate";

const STATS = [
  { label: "Students present", value: "1,128", note: "of 1,197 · 94.2%", tone: "text-emerald-600" },
  { label: "Fees collected today", value: "Rs 2,48,500", note: "42 receipts", tone: "text-emerald-600" },
  { label: "Staff on duty", value: "58 / 61", note: "via biometric", tone: "text-[#2563EB]" },
  { label: "Dues this month", value: "Rs 6.2L", note: "reminders sent", tone: "text-amber-600" },
] as const;

const PUNCHES = [
  { time: "07:58", name: "Sita Sharma", role: "Teacher" },
  { time: "07:56", name: "Ramesh Thapa", role: "Driver" },
  { time: "07:54", name: "Anita Gurung", role: "Accountant" },
  { time: "07:51", name: "Bikash Rai", role: "Teacher" },
] as const;

const CLASSES = [
  { name: "Grade 10 A", present: 38, total: 40 },
  { name: "Grade 9 B", present: 41, total: 44 },
  { name: "Grade 8 A", present: 35, total: 36 },
  { name: "Grade 7 C", present: 29, total: 34 },
] as const;

function HeroDashboard() {
  return (
    <WindowFrame url="sikshyastra.kree.com.np/admin" className="landing-float">
      <div className="grid gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-[#061433]">Today at school</p>
            <p className="text-xs text-[#7A8599]">
              <TodayBsDate /> · sample data
            </p>
          </div>
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
            <span className="landing-pulse size-1.5 rounded-full bg-emerald-500" />
            Live
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {STATS.map((stat) => (
            <div key={stat.label} className="rounded-xl border border-[#E8EDF6] bg-[#FAFBFE] p-3">
              <p className="text-[11px] text-[#7A8599]">{stat.label}</p>
              <p className="mt-1 font-mono text-base font-semibold tracking-tight text-[#061433] sm:text-lg">{stat.value}</p>
              <p className={`text-[11px] font-medium ${stat.tone}`}>{stat.note}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div className="rounded-xl border border-[#E8EDF6] p-3">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#061433]">
              <Fingerprint className="size-3.5 text-[#2563EB]" /> Biometric punches
            </p>
            <ul className="space-y-1.5">
              {PUNCHES.map((punch, index) => (
                <li
                  key={punch.name}
                  className="landing-row flex items-center justify-between text-[11px]"
                  style={{ animationDelay: `${index * 120}ms` }}
                >
                  <span className="font-mono text-[#7A8599]">{punch.time}</span>
                  <span className="flex-1 truncate px-2 text-[#1F2A44]">{punch.name}</span>
                  <span className="rounded bg-[#EEF3FD] px-1.5 py-0.5 text-[10px] text-[#02367B]">IN</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-[#E8EDF6] p-3">
            <p className="mb-2 text-xs font-semibold text-[#061433]">Attendance by class</p>
            <ul className="space-y-2">
              {CLASSES.map((item) => {
                const percent = Math.round((item.present / item.total) * 100);
                return (
                  <li key={item.name} className="text-[11px]">
                    <div className="flex justify-between text-[#3A4766]">
                      <span>{item.name}</span>
                      <span className="font-mono">{percent}%</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EEF3FD]">
                      <div className="landing-bar h-full rounded-full bg-[#02367B]" style={{ width: `${percent}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </WindowFrame>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden pb-20 pt-10 sm:pt-16">
      <div className="landing-grid pointer-events-none absolute inset-0 -z-10" aria-hidden />
      <div
        className="pointer-events-none absolute -top-40 right-[-10%] -z-10 size-[560px] rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.18),transparent)]"
        aria-hidden
      />
      <Container className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D5E0F5] bg-white px-3 py-1 text-xs font-medium text-[#02367B]">
            <span className="size-1.5 rounded-full bg-[#2563EB]" />
            Nepal&apos;s complete school management system
          </span>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-[-0.04em] text-[#061433] sm:text-5xl lg:text-6xl">
            Run your school on{" "}
            <span className="relative whitespace-nowrap text-[#02367B]">
              one system
              <svg viewBox="0 0 220 12" className="absolute -bottom-2 left-0 h-3 w-full" aria-hidden preserveAspectRatio="none">
                <path d="M2 9 C 60 2, 160 2, 218 8" stroke="#2563EB" strokeWidth="3" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            , not ten registers.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#4A5672]">
            Attendance, fees, exams, accounts, library, transport and payroll, connected in one place. Teachers and
            parents get their own app. You get the whole picture, live.
          </p>
          <div className="mt-5">
            <RotatingTagline lines={NEPALI_TAGLINES} />
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <PrimaryLink href="#demo">
              Book a free demo <ArrowRight className="size-4" />
            </PrimaryLink>
            <SecondaryLink href="#product">
              <PlayCircle className="size-4" /> Take the product tour
            </SecondaryLink>
          </div>
          <ul className="mt-8 grid grid-cols-1 gap-2 text-sm text-[#3A4766] sm:grid-cols-2">
            {TRUST_CHIPS.map((chip) => (
              <li key={chip} className="flex items-center gap-2">
                <span className="grid size-5 place-items-center rounded-full bg-[#EEF3FD]">
                  <Check className="size-3 text-[#02367B]" strokeWidth={3} />
                </span>
                {chip}
              </li>
            ))}
          </ul>
        </div>
        <HeroDashboard />
      </Container>
    </section>
  );
}
