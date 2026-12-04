import { UpsertPrintPreferenceDto } from "./print-preference.dto";
import { printPreferenceRepository } from "./print-preference.repo";

export type ServiceError = Error & { statusCode?: number; details?: unknown };

const DEFAULT_VARIANT = "modern";
const DEFAULT_PAPER_SIZE = "A4";

type PreferenceView = { docKind: string; variant: string; paperSize: string; options: Record<string, boolean> };

const toView = (record: { docKind: string; variant: string; paperSize: string; options: unknown }): PreferenceView => ({
  docKind: record.docKind,
  variant: record.variant,
  paperSize: record.paperSize,
  options: (record.options ?? {}) as Record<string, boolean>,
});

class PrintPreferenceService {
  /** Never throws for a missing row — an unset preference just means "use the default". */
  async getByDocKind(docKind: string) {
    const record = await printPreferenceRepository.findByDocKind(docKind);
    return {
      docKind,
      variant: record?.variant ?? DEFAULT_VARIANT,
      paperSize: record?.paperSize ?? DEFAULT_PAPER_SIZE,
      options: (record?.options ?? {}) as Record<string, boolean>,
    };
  }

  async listAll() {
    const records = await printPreferenceRepository.findAll();
    return records.map(toView);
  }

  async setByDocKind(docKind: string, data: UpsertPrintPreferenceDto) {
    const record = await printPreferenceRepository.upsert(docKind, data.variant, data.paperSize, data.options);
    return toView(record);
  }
}

export const printPreferenceService = new PrintPreferenceService();
