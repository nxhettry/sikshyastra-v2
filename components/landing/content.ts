import {
  BadgeCheck,
  BookOpen,
  Bus,
  CalendarDays,
  ClipboardCheck,
  FileSpreadsheet,
  Fingerprint,
  GraduationCap,
  HandCoins,
  Landmark,
  Library,
  MessageSquare,
  NotebookPen,
  School,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export const CONTACT = {
  primaryPhone: "9746879862",
  phones: ["9714549307", "9714549308", "9714549309", "9746879862", "9852655907"],
  whatsapp: "9779746879862",
  company: "Kree Multipurpose Pvt. Ltd.",
  companyUrl: "https://kree.com.np",
  siblingProduct: { name: "Restrofuel", url: "https://restrofuel.kree.com.np" },
} as const;

export const NAV_LINKS = [
  { label: "Product", href: "#product" },
  { label: "Modules", href: "#modules" },
  { label: "How it works", href: "#how" },
  { label: "About", href: "#about" },
  { label: "FAQ", href: "#faq" },
] as const;

export const NEPALI_TAGLINES = [
  "हरेक विद्यार्थीको हाजिरी, एकै क्लिकमा।",
  "शुल्क, बिल र हिसाब — सबै एकै ठाउँमा।",
  "अभिभावकलाई सूचना, सिधै मोबाइलमा।",
  "नतिजा र मार्कसिट, मिनेटमै तयार।",
] as const;

export const TRUST_CHIPS = [
  "Bikram Sambat & AD dates",
  "Biometric attendance ready",
  "Double-entry accounting",
  "Installs on any phone",
] as const;

export const MARQUEE_ITEMS = [
  "Student records",
  "Admissions",
  "Attendance",
  "Biometric devices",
  "Class routine",
  "Teacher logbook",
  "Homework",
  "Exams & marks",
  "Report cards",
  "Fee billing",
  "Auto monthly invoices",
  "Receipts",
  "Double-entry books",
  "Payroll",
  "Library",
  "Transport",
  "Notices",
  "Parent app",
  "Promotion & rollover",
  "Roles & permissions",
] as const;

export const FACTS = [
  { value: "20+", label: "Modules that share one live database" },
  { value: "BS + AD", label: "Every date shown in both calendars" },
  { value: "3 apps", label: "Admin panel, staff app and parent app" },
  { value: "Rs 0", label: "Extra cost for separate accounting software" },
] as const;

export type TourTabId = "admin" | "teacher" | "parent" | "fees" | "exams";

type TourTab = { id: TourTabId; label: string; title: string; description: string };

export const TOUR_TABS: [TourTab, ...TourTab[]] = [
  {
    id: "admin",
    label: "Admin panel",
    title: "The whole school on one screen.",
    description:
      "Principals and administrators see attendance, fee collection, staff and notices live, with every section locked to the right role.",
  },
  {
    id: "teacher",
    label: "Teacher app",
    title: "Attendance and logbook from the classroom.",
    description:
      "Teachers mark attendance, fill the daily logbook, post homework and enter marks from their phone. No register to carry back.",
  },
  {
    id: "parent",
    label: "Parent app",
    title: "Parents stop calling the office.",
    description:
      "Guardians see attendance, homework, fee dues, notices and results for each child, with push notifications the moment something changes.",
  },
  {
    id: "fees",
    label: "Fees & accounts",
    title: "Bills itself every month. Balances itself every day.",
    description:
      "Monthly invoices go out automatically from your fee rules. Every receipt posts to double-entry books, from day book to balance sheet.",
  },
  {
    id: "exams",
    label: "Exams & results",
    title: "Report cards without the late nights.",
    description:
      "Set up terms and exams, let teachers enter marks per subject, and print report cards and marksheets for the whole class at once.",
  },
];

export type Highlight = { icon: LucideIcon; title: string; description: string };

export const DIFFERENTIATORS: Highlight[] = [
  {
    icon: Fingerprint,
    title: "Biometric attendance, synced on its own",
    description:
      "Connect your fingerprint or face devices. Punches arrive in Sikshyastra, are paired into in and out times and land on the right Nepali day.",
  },
  {
    icon: CalendarDays,
    title: "Built on the Nepali calendar",
    description:
      "Academic years, billing months and routines follow Bikram Sambat, with the AD date always beside it.",
  },
  {
    icon: Landmark,
    title: "Accounting your auditor will accept",
    description:
      "Journals, ledgers, trial balance, profit & loss and balance sheet. Dharauti, refunds and write-offs included.",
  },
  {
    icon: ShieldCheck,
    title: "Everyone sees only what they should",
    description:
      "Roles and permissions down to each section. An accountant never sees marks; a teacher never sees salaries.",
  },
];

export const MODULES: Highlight[] = [
  { icon: Users, title: "Student records", description: "Profiles, guardians, documents and admission history." },
  { icon: ClipboardCheck, title: "Attendance", description: "Students and staff, by class, department or device." },
  { icon: CalendarDays, title: "Routine & schedule", description: "Class routines and teacher timetables." },
  { icon: NotebookPen, title: "Logbook & homework", description: "What was taught and what is due, every day." },
  { icon: GraduationCap, title: "Exams & report cards", description: "Marks entry, class tests, results and printing." },
  { icon: HandCoins, title: "Fees & billing", description: "Fee rules, monthly invoices, receipts and dues." },
  { icon: FileSpreadsheet, title: "Accounting", description: "Double-entry books, vendors, purchases and assets." },
  { icon: Wallet, title: "Payroll", description: "Staff salary and payroll records." },
  { icon: Library, title: "Library", description: "Books, issues and returns." },
  { icon: Bus, title: "Transport", description: "Routes, vehicles and student assignments." },
  { icon: MessageSquare, title: "Notices & messages", description: "Push notices to staff, students and parents." },
  { icon: BookOpen, title: "Courses & syllabus", description: "Subjects, syllabus and course structure." },
];

export const COMPARISON = [
  {
    topic: "Daily attendance",
    us: "Marked on a phone or pulled from biometric devices, visible to parents instantly",
    them: "Paper registers counted at the end of the month",
  },
  {
    topic: "Fee collection",
    us: "Invoices generated monthly from fee rules, dues tracked per student",
    them: "Receipt books and a separate Excel sheet",
  },
  {
    topic: "Accounting",
    us: "Every receipt and payment posts to double-entry books on its own",
    them: "Re-typed into separate accounting software",
  },
  {
    topic: "Results",
    us: "Teachers enter marks once; report cards print for the whole class",
    them: "Copy-pasting marks into templates for days",
  },
  {
    topic: "Talking to parents",
    us: "Notices, homework and results pushed to the parent app",
    them: "Phone calls, diaries and printed circulars",
  },
] as const;

export const STEPS = [
  {
    title: "A free demo for your school",
    description: "We walk your team through Sikshyastra with your own classes, fee structure and calendar.",
  },
  {
    title: "We set it up for you",
    description: "We import students, staff, subjects and fee rules from your existing sheets and connect your devices.",
  },
  {
    title: "One training session",
    description: "Admin, accounts and teachers learn it together. If they can use a phone, they can use Sikshyastra.",
  },
  {
    title: "We stay with you",
    description: "Updates, year-end rollover and a team in Nepal that picks up the phone.",
  },
] as const;

export const AUDIENCES: Highlight[] = [
  { icon: School, title: "Schools", description: "From Montessori to Class 12, with sections, streams and batches." },
  { icon: GraduationCap, title: "Colleges & +2", description: "Programmes, batches and course structures." },
  { icon: Smartphone, title: "Parents & students", description: "An app they install from the browser, no store needed." },
  { icon: BadgeCheck, title: "Trusts & groups", description: "Each school gets its own separate space, data and settings." },
];

export const FAQS = [
  {
    question: "Do teachers and parents need to install anything?",
    answer:
      "No app store needed. Sikshyastra opens in any phone browser and can be added to the home screen like a normal app, with push notifications.",
  },
  {
    question: "Does it work with our fingerprint attendance machine?",
    answer:
      "Sikshyastra connects to common biometric attendance devices and syncs punches automatically. Tell us your device model at the demo and we will confirm.",
  },
  {
    question: "Can we use Bikram Sambat dates?",
    answer:
      "Yes. Academic years, billing months, attendance and reports follow BS, with the AD date shown beside it everywhere.",
  },
  {
    question: "Is the accounting good enough for our auditor?",
    answer:
      "It is full double-entry accounting: journals, ledgers, trial balance, profit & loss and balance sheet, with every fee receipt posted automatically.",
  },
  {
    question: "We have all our data in Excel. Do we start from zero?",
    answer:
      "No. Students, staff and other records can be bulk-uploaded from spreadsheets, and our team helps you do it during setup.",
  },
  {
    question: "Is our data safe and private?",
    answer:
      "Each school's data is kept separate and every user only sees the sections their role allows. Your data belongs to your school.",
  },
  {
    question: "How much does it cost?",
    answer:
      "It depends on your number of students and the modules you need. After the demo we give you a clear written quote.",
  },
] as const;

export const INSTITUTION_TYPES = [
  "School (up to Class 10)",
  "Higher secondary (+2)",
  "Montessori / pre-school",
  "College",
  "Group of schools",
  "Other",
] as const;
