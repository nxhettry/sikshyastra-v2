/** Single place that formats "Class - Section" without doubling when both halves match. */
export function formatClassLabel(className?: string | null, sectionName?: string | null): string {
  const cls = (className ?? "").trim();
  const sec = (sectionName ?? "").trim();
  if (!cls) return sec;
  if (isDuplicateSection(cls, sec)) return cls;
  return `${cls} - ${sec}`;
}

/** True when the section adds no information (missing, dash, or same as class). */
export function isDuplicateSection(className?: string | null, sectionName?: string | null): boolean {
  const sec = (sectionName ?? "").trim();
  if (!sec || sec === "—" || sec === "-") return true;
  return sec.toLowerCase() === (className ?? "").trim().toLowerCase();
}
