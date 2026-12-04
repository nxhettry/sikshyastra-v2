const needsQuoting = /[",\r\n]/;

// Prefixes cells that spreadsheet apps would run as formulas.
const formulaStart = /^[=+\-@\t\r]/;

export const csvCell = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  let text = value instanceof Date ? value.toISOString() : String(value);
  if (formulaStart.test(text)) text = `'${text}`;
  return needsQuoting.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const csvRow = (values: unknown[]): string => `${values.map(csvCell).join(",")}\r\n`;
