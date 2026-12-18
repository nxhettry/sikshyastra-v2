import { memo } from "react";
import { Bell, BookOpen, CheckCircle2, Printer, Receipt } from "lucide-react";
import type { TourTabId } from "./content";
import { PhoneFrame, WindowFrame } from "./primitives";

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[#E8EDF6] bg-[#FAFBFE] p-3">
      <p className="text-[11px] text-[#7A8599]">{label}</p>
      <p className="mt-1 font-mono text-base font-semibold text-[#061433]">{value}</p>
    </div>
  );
}

function AdminPreview() {
  const sections = ["Dashboard", "Students", "Attendance", "Exams", "Fees", "Accounting", "Library", "Transport"];
  return (
    <WindowFrame url="sikshyastra.kree.com.np/admin">
      <div className="grid grid-cols-[120px_1fr] text-[12px] sm:grid-cols-[150px_1fr]">
        <aside className="space-y-0.5 border-r border-[#E8EDF6] bg-[#02367B] p-2.5 text-white/80">
          {sections.map((section, index) => (
            <p key={section} className={index === 0 ? "rounded-md bg-white/15 px-2 py-1.5 text-white" : "px-2 py-1.5"}>
              {section}
            </p>
          ))}
        </aside>
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <MiniStat label="Students" value="1,197" />
            <MiniStat label="Staff" value="61" />
            <MiniStat label="Classes" value="28" />
          </div>
          <div className="rounded-xl border border-[#E8EDF6] p-3">
            <p className="mb-2 font-semibold text-[#061433]">Notices</p>
            {["Dashain vacation from 15 Asoj", "Parent-teacher meeting, Saturday", "Terminal exam routine published"].map((notice) => (
              <p key={notice} className="flex items-center gap-2 border-t border-[#F0F3F9] py-1.5 text-[#3A4766] first:border-0">
                <Bell className="size-3 text-[#2563EB]" /> {notice}
              </p>
            ))}
          </div>
        </div>
      </div>
    </WindowFrame>
  );
}

function TeacherPreview() {
  const students = [
    { name: "Aarav Shrestha", present: true },
    { name: "Bina Karki", present: true },
    { name: "Chirag Adhikari", present: false },
    { name: "Diya Maharjan", present: true },
    { name: "Elina Tamang", present: true },
  ];
  return (
    <PhoneFrame>
      <p className="text-[11px] text-[#7A8599]">Grade 8 · Section A</p>
      <p className="text-sm font-semibold text-[#061433]">Mark attendance</p>
      <ul className="mt-3 space-y-1.5">
        {students.map((student) => (
          <li key={student.name} className="flex items-center justify-between rounded-lg bg-white px-2.5 py-2 text-[12px] shadow-sm">
            <span className="text-[#1F2A44]">{student.name}</span>
            <span
              className={
                student.present
                  ? "rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                  : "rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-600"
              }
            >
              {student.present ? "P" : "A"}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" tabIndex={-1} className="mt-3 w-full rounded-lg bg-[#02367B] py-2 text-[12px] font-semibold text-white">
        Save · 35 / 36 present
      </button>
    </PhoneFrame>
  );
}

function ParentPreview() {
  const items = [
    { icon: CheckCircle2, title: "Present today", note: "Checked in 07:46", tone: "text-emerald-600" },
    { icon: BookOpen, title: "Homework: Science", note: "Due tomorrow", tone: "text-[#2563EB]" },
    { icon: Receipt, title: "Kartik fee", note: "Rs 4,500 due", tone: "text-amber-600" },
    { icon: Bell, title: "Result published", note: "First terminal", tone: "text-[#02367B]" },
  ];
  return (
    <PhoneFrame>
      <div className="rounded-xl bg-[#02367B] p-3 text-white">
        <p className="text-[11px] text-white/70">My child</p>
        <p className="text-sm font-semibold">Aarav Shrestha · Grade 8 A</p>
        <p className="mt-2 font-mono text-[11px] text-white/80">Attendance this month · 96%</p>
      </div>
      <ul className="mt-3 space-y-1.5">
        {items.map((item) => (
          <li key={item.title} className="flex items-center gap-2.5 rounded-lg bg-white px-2.5 py-2 shadow-sm">
            <item.icon className={`size-4 ${item.tone}`} />
            <div className="text-[12px]">
              <p className="font-medium text-[#1F2A44]">{item.title}</p>
              <p className="text-[10px] text-[#7A8599]">{item.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </PhoneFrame>
  );
}

function FeesPreview() {
  const rows = [
    { account: "Cash A/c", dr: "1,12,000", cr: "" },
    { account: "Bank A/c", dr: "1,36,500", cr: "" },
    { account: "Tuition fee A/c", dr: "", cr: "2,10,000" },
    { account: "Transport fee A/c", dr: "", cr: "38,500" },
  ];
  return (
    <WindowFrame url="sikshyastra.kree.com.np/admin/accounting/journals">
      <div className="space-y-3 p-4 text-[12px]">
        <div className="grid grid-cols-3 gap-2.5">
          <MiniStat label="Invoiced · Kartik" value="Rs 18.4L" />
          <MiniStat label="Collected" value="Rs 12.2L" />
          <MiniStat label="Due" value="Rs 6.2L" />
        </div>
        <div className="overflow-hidden rounded-xl border border-[#E8EDF6]">
          <div className="flex items-center justify-between bg-[#F8FAFD] px-3 py-2">
            <p className="font-semibold text-[#061433]">Day book · Journal</p>
            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Balanced ✓</span>
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide text-[#7A8599]">
                <th className="px-3 py-1.5 font-medium">Account</th>
                <th className="px-3 py-1.5 text-right font-medium">Dr</th>
                <th className="px-3 py-1.5 text-right font-medium">Cr</th>
              </tr>
            </thead>
            <tbody className="font-mono text-[#1F2A44]">
              {rows.map((row) => (
                <tr key={row.account} className="border-t border-[#F0F3F9]">
                  <td className="px-3 py-1.5 font-sans">{row.account}</td>
                  <td className="px-3 py-1.5 text-right">{row.dr}</td>
                  <td className="px-3 py-1.5 text-right">{row.cr}</td>
                </tr>
              ))}
              <tr className="border-t border-[#E8EDF6] font-semibold">
                <td className="px-3 py-1.5 font-sans">Total</td>
                <td className="px-3 py-1.5 text-right">2,48,500</td>
                <td className="px-3 py-1.5 text-right">2,48,500</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-[#7A8599]">Posted automatically from today&apos;s fee receipts</p>
      </div>
    </WindowFrame>
  );
}

function ExamsPreview() {
  const subjects = [
    { name: "English", marks: 86, grade: "A" },
    { name: "Nepali", marks: 78, grade: "B+" },
    { name: "Mathematics", marks: 92, grade: "A+" },
    { name: "Science", marks: 88, grade: "A" },
    { name: "Social Studies", marks: 74, grade: "B+" },
  ];
  return (
    <WindowFrame url="sikshyastra.kree.com.np/admin/exams">
      <div className="p-4 text-[12px]">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="font-semibold text-[#061433]">First Terminal Examination</p>
            <p className="text-[11px] text-[#7A8599]">Aarav Shrestha · Grade 8 A · Roll 1</p>
          </div>
          <span className="flex items-center gap-1 rounded-full bg-[#EEF3FD] px-2.5 py-1 text-[10px] font-semibold text-[#02367B]">
            <Printer className="size-3" /> Print class
          </span>
        </div>
        <ul className="space-y-1.5">
          {subjects.map((subject) => (
            <li key={subject.name} className="grid grid-cols-[1fr_auto_auto] items-center gap-3">
              <span className="text-[#1F2A44]">{subject.name}</span>
              <span className="h-1.5 w-24 overflow-hidden rounded-full bg-[#EEF3FD] sm:w-36">
                <span className="landing-bar block h-full rounded-full bg-[#2563EB]" style={{ width: `${subject.marks}%` }} />
              </span>
              <span className="w-8 text-right font-mono font-semibold text-[#02367B]">{subject.grade}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between rounded-lg bg-[#F5F7FB] px-3 py-2 font-mono">
          <span className="font-sans text-[#5B6782]">Percentage</span>
          <span className="font-semibold text-[#061433]">83.6%</span>
        </div>
      </div>
    </WindowFrame>
  );
}

const PREVIEWS: Record<TourTabId, React.ComponentType> = {
  admin: AdminPreview,
  teacher: TeacherPreview,
  parent: ParentPreview,
  fees: FeesPreview,
  exams: ExamsPreview,
};

export const TourPreview = memo(function TourPreview({ id }: { id: TourTabId }) {
  const Preview = PREVIEWS[id];
  return <Preview />;
});
