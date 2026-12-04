export type SchoolNameParts = {
  schoolName: string;
  schoolNamePrefix?: string | null;
  logoUrl?: string | null;
};

type IdentityLayout = "row" | "stacked";

type IdentityOptions = {
  layout?: IdentityLayout;
  logoHeight?: string;
  prefixSize?: string;
};

export const getFullSchoolName = ({ schoolName, schoolNamePrefix }: SchoolNameParts) =>
  [schoolNamePrefix?.trim(), schoolName].filter(Boolean).join(" ");

/**
 * School identity block for HTML-string print templates: optional logo, then a small prefix line
 * on top with the main name (<h1>) beneath it. All styling is inline so it survives being written
 * into a fresh popup window that has none of the app's stylesheets.
 */
export const renderSchoolIdentityHtml = (
  { schoolName, schoolNamePrefix, logoUrl }: SchoolNameParts,
  escape: (value: string | undefined) => string,
  { layout = "row", logoHeight = "16mm", prefixSize = "12px" }: IdentityOptions = {},
) => {
  const stacked = layout === "stacked";
  const prefix = schoolNamePrefix?.trim();
  const logo = logoUrl
    ? `<img src="${escape(logoUrl)}" alt="" style="height:${logoHeight};max-width:26mm;object-fit:contain;flex:0 0 auto;${stacked ? "margin-bottom:4px;" : ""}" />`
    : "";
  const prefixHtml = prefix
    ? `<div style="display:block;font-size:${prefixSize};font-weight:600;letter-spacing:.04em;line-height:1.2;margin-bottom:2px;">${escape(prefix)}</div>`
    : "";
  const flex = stacked ? "flex-direction:column;justify-content:center;text-align:center;" : "gap:10px;";
  return `<div style="display:flex;align-items:center;${flex}">${logo}<div>${prefixHtml}<h1>${escape(schoolName)}</h1></div></div>`;
};

const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escapeHtml = (value: string | undefined) => (value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
