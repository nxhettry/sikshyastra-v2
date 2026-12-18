/**
 * Number templates for receipts, vouchers, symbol numbers, certificates and rolls (number_formats).
 * `{SEQ:n}` is the counter zero-padded to n digits; the rest of the template, resolved, is the
 * counter's key, so each fiscal year or batch counts from 1 on its own.
 */
export const NUMBER_TOKENS = ["FY", "BSYY", "PROG", "INTAKE", "BATCH", "SEC", "TYPE"] as const;
export type NumberToken = (typeof NUMBER_TOKENS)[number];
export type NumberTokenValues = Partial<Record<NumberToken, string>>;

const TOKEN = /\{([A-Z]+)(?::(\d))?\}/g;
const MAX_PAD = 9;

export type TemplateCheck = { ok: true; tokens: NumberToken[] } | { ok: false; error: string };

export const checkNumberTemplate = (template: string): TemplateCheck => {
  const tokens: NumberToken[] = [];
  let seq = 0;
  for (const [, name, pad] of template.matchAll(TOKEN)) {
    if (name === "SEQ") {
      seq += 1;
      if (pad !== undefined && (Number(pad) < 1 || Number(pad) > MAX_PAD)) return { ok: false, error: "SEQ padding must be 1–9" };
    } else if ((NUMBER_TOKENS as readonly string[]).includes(name ?? "")) {
      if (pad !== undefined) return { ok: false, error: `{${name}} takes no padding` };
      tokens.push(name as NumberToken);
    } else {
      return { ok: false, error: `Unknown token {${name}}` };
    }
  }
  if (seq !== 1) return { ok: false, error: "The template needs exactly one {SEQ} or {SEQ:n}" };
  if (template.length > 64) return { ok: false, error: "The template is too long" };
  return { ok: true, tokens };
};

export interface ResolvedTemplate {
  /** The template with every token but SEQ filled in: one counter per key. */
  key: string;
  format: (n: number) => string;
}

export const resolveNumberTemplate = (template: string, values: NumberTokenValues): ResolvedTemplate => {
  const check = checkNumberTemplate(template);
  if (!check.ok) throw new Error(check.error);
  const missing = check.tokens.filter((t) => !values[t]);
  if (missing.length) throw new Error(`Missing values for ${missing.map((t) => `{${t}}`).join(", ")}`);

  const fill = (seq: (pad: number) => string) =>
    template.replace(TOKEN, (_, name: string, pad?: string) => (name === "SEQ" ? seq(Number(pad ?? 1)) : values[name as NumberToken]!));

  return {
    key: fill(() => "{SEQ}"),
    format: (n) => fill((pad) => String(n).padStart(pad, "0")),
  };
};
