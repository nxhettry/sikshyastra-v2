import prisma from "../../lib/prisma";

// schoolId is injected automatically by the tenant-scoping Prisma extension
// (see prisma.ts) for every model listed in tenant-scoped-models.ts — never
// pass it explicitly here.
const printPreferenceModel = (prisma as unknown as { printPreference: any }).printPreference;

export type PrintPreferenceRecord = {
  id: string;
  schoolId: string;
  docKind: string;
  variant: string;
  paperSize: string;
  options: Record<string, boolean>;
  updatedAt: Date;
};

class PrintPreferenceRepository {
  async findByDocKind(docKind: string): Promise<PrintPreferenceRecord | null> {
    return printPreferenceModel.findFirst({ where: { docKind } });
  }

  async findAll(): Promise<PrintPreferenceRecord[]> {
    return printPreferenceModel.findMany({});
  }

  /**
   * schoolId is stamped into `create` by the tenant-scoping extension, so the
   * `create` branch below only needs the fields the extension doesn't add.
   */
  async upsert(
    docKind: string,
    variant: string,
    paperSize: string,
    options: Record<string, boolean>
  ): Promise<PrintPreferenceRecord> {
    const existing = await this.findByDocKind(docKind);
    if (existing) {
      return printPreferenceModel.update({
        where: { id: existing.id },
        data: { variant, paperSize, options },
      });
    }
    return printPreferenceModel.create({ data: { docKind, variant, paperSize, options } });
  }
}

export const printPreferenceRepository = new PrintPreferenceRepository();
