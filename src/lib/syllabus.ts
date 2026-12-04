
export type SyllabusSection = "THEORY" | "PRACTICAL";
export interface SyllabusSubunit { id: string; label: string }
export interface SyllabusTopic {
  id: string; label: string; subunitId?: string;
  completionStatus?: string; lastUpdatedLogId?: string;
}
export interface SyllabusUnit {
  id: string; label: string; section?: SyllabusSection;
  subunits?: SyllabusSubunit[]; topics: SyllabusTopic[];
}
export const stripSyllabusHours = (label: string) => label
  .replace(/\s*\(?\s*[0-9\u0966-\u096f]+(?:\.[0-9]+)?\s*(?:hours?|hrs?\.?|\u0918\u0923\u094d\u091f\u093e)(?:\s*\/\s*week)?\s*\)?\s*$/i, "")
  .replace(/[:;,]\s*$/, "").trim();
export const topicPath = (unit: Pick<SyllabusUnit, "subunits">, topic: SyllabusTopic) => {
  const subunit = unit.subunits?.find(s => s.id === topic.subunitId);
  return subunit ? subunit.label + " / " + topic.label : topic.label;
};
export function parseSyllabusText(raw: string): SyllabusUnit[] {
  const units: SyllabusUnit[] = [];
  let section: SyllabusSection = "THEORY";
  let current: SyllabusUnit | undefined;
  let subunit: SyllabusSubunit | undefined;
  for (const line of raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
    if (/^\[?(theory|practical)\]?\s*:?$/i.test(line)) {
      section = /practical/i.test(line) ? "PRACTICAL" : "THEORY";
      current = undefined; subunit = undefined; continue;
    }
    if (/^(total|lecture|tutorial|lab)\s*:/i.test(line) || /hours?\s*\/\s*week/i.test(line)) continue;
    if (/^(references?|final written|assessment|examination scheme)/i.test(line)) { current = undefined; continue; }
    const sub = line.match(/^(?:sub[ -]?unit\s*:?\s*)?(\d+\.\d+)\.?\s*[:=-]?\s+(.+)$/i);
    if (sub && current) {
      subunit = {id: crypto.randomUUID(), label: sub[1] + " " + stripSyllabusHours(sub[2])};
      (current.subunits ??= []).push(subunit); continue;
    }
    const heading = line.match(/^(?:unit\s*[:=-]?\s*)?(\d+)[.:=]?\s+(.+)$/i);
    if (heading) {
      current = {id: crypto.randomUUID(), label: stripSyllabusHours(heading[2]), section, subunits: [], topics: []};
      units.push(current); subunit = undefined; continue;
    }
    if (!current) continue;
    const label = line.replace(/^[•▪*-]\s*/, "");
    current.topics.push({id: crypto.randomUUID(), label, ...(subunit ? {subunitId: subunit.id} : {})});
  }
  return units;
}
