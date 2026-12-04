import { printWindowWhenReady } from "@/lib/print-when-ready";
import { escapeHtml, renderSchoolIdentityHtml } from "@/lib/school-name";
import type { SchoolBrand } from "./types";

export interface FeeAdjustmentDocument {
  title: string;
  number: string;
  date: string;
  studentName: string;
  admissionNo?: string;
  rows: { label: string; amount: number }[];
  total: number;
  /** Extra detail lines, e.g. reason, payment method. */
  details: { label: string; value: string }[];
}

const money = (n: number) => `Rs. ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const buildHtml = (school: SchoolBrand, doc: FeeAdjustmentDocument) => {
  const rows = doc.rows
    .map((r) => `<tr><td>${escapeHtml(r.label)}</td><td class="r">${money(r.amount)}</td></tr>`)
    .join("");
  const details = doc.details
    .map((d) => `<div><b>${escapeHtml(d.label)}:</b> ${escapeHtml(d.value)}</div>`)
    .join("");
  return `<!DOCTYPE html><html><head><title>${escapeHtml(doc.title)} ${escapeHtml(doc.number)}</title>
<style>
  body{font-family:Arial,sans-serif;font-size:12px;color:#111;margin:16mm;}
  h1{font-size:18px;margin:0;} h2{font-size:14px;text-align:center;margin:12px 0;letter-spacing:.08em;}
  .c{text-align:center;} .meta{display:flex;justify-content:space-between;margin:8px 0;}
  table{width:100%;border-collapse:collapse;margin-top:8px;} td,th{border-bottom:1px solid #ddd;padding:6px 4px;text-align:left;}
  .r{text-align:right;} .total td{font-weight:bold;border-top:2px solid #111;}
  .details{margin-top:12px;line-height:1.6;} .sign{margin-top:40px;display:flex;justify-content:space-between;}
</style></head><body>
  <div class="c">
    ${renderSchoolIdentityHtml(school, escapeHtml, { layout: "stacked" })}
    ${school.address ? `<div>${escapeHtml(school.address)}</div>` : ""}
    ${school.phone ? `<div>Ph: ${escapeHtml(school.phone)}</div>` : ""}
  </div>
  <h2>${escapeHtml(doc.title.toUpperCase())}</h2>
  <div class="meta"><div><b>No:</b> ${escapeHtml(doc.number)}</div><div><b>Date:</b> ${escapeHtml(doc.date)}</div></div>
  <div class="meta"><div><b>Student:</b> ${escapeHtml(doc.studentName)}</div>${
    doc.admissionNo ? `<div><b>Admission No:</b> ${escapeHtml(doc.admissionNo)}</div>` : ""
  }</div>
  <table><thead><tr><th>Particulars</th><th class="r">Amount</th></tr></thead>
  <tbody>${rows}<tr class="total"><td>Total</td><td class="r">${money(doc.total)}</td></tr></tbody></table>
  <div class="details">${details}</div>
  <div class="sign"><div>Prepared by</div><div>Authorised signature</div></div>
</body></html>`;
};

/** Opens a print window for a credit note or refund voucher. */
export const printFeeAdjustment = (school: SchoolBrand, doc: FeeAdjustmentDocument) => {
  const win = window.open("", "_blank", "width=720,height=900");
  if (!win) return;
  win.document.write(buildHtml(school, doc));
  win.document.close();
  void printWindowWhenReady(win);
};
