import prisma from "../../lib/prisma";
import type { CreateFeeHeadInput, UpdateFeeHeadInput } from "./fee-head.dto";

const db = prisma as any;

type ServiceError = Error & { statusCode?: number };

const err = (msg: string, statusCode: number): ServiceError => {
  const e = new Error(msg) as ServiceError;
  e.statusCode = statusCode;
  return e;
};

/** Built-in heads every school has; keys match the GL income mapping. */
export const SYSTEM_FEE_HEADS = [
  { key: "admission", label: "Admission Fee" },
  { key: "tuition", label: "Tuition Fee" },
  { key: "exam", label: "Exam Fee" },
  { key: "uniform", label: "Uniform Fee" },
  { key: "sports", label: "Sports Fee" },
  { key: "transport", label: "Transport Fee" },
  { key: "extra", label: "Extra Fee" },
  { key: "other", label: "Other Fee" },
] as const;

const keyFromLabel = (label: string) => {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40);
  return /^[a-z]/.test(slug) ? slug : `head_${slug}`.slice(0, 40);
};

const format = (row: any) => ({
  id: row.id,
  key: row.key,
  label: row.label,
  isSystem: row.isSystem,
  isActive: row.isActive,
  sortOrder: row.sortOrder,
});

class FeeHeadService {
  /** Seeds the built-in heads for a school that has none yet (new schools). */
  private async ensureSystemHeads(client: any = db) {
    await client.feeHead.createMany({
      data: SYSTEM_FEE_HEADS.map((h, i) => ({ key: h.key, label: h.label, isSystem: true, sortOrder: i + 1 })),
      skipDuplicates: true,
    });
  }

  async list(activeOnly = false) {
    let rows = await db.feeHead.findMany({
      where: activeOnly ? { isActive: true } : {},
      orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
    });
    if (rows.length === 0) {
      await this.ensureSystemHeads();
      rows = await db.feeHead.findMany({
        where: activeOnly ? { isActive: true } : {},
        orderBy: [{ sortOrder: "asc" }, { label: "asc" }],
      });
    }
    return rows.map(format);
  }

  async create(data: CreateFeeHeadInput, actorId: string) {
    await this.ensureSystemHeads();
    const key = data.key ?? keyFromLabel(data.label);
    const clash = await db.feeHead.findFirst({ where: { key } });
    if (clash) throw err(`A fee head with the key "${key}" already exists`, 409);
    const top = await db.feeHead.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
    const row = await db.feeHead.create({
      data: { key, label: data.label, sortOrder: (top?.sortOrder ?? 0) + 1, createdBy: actorId },
    });
    return format(row);
  }

  /** Label and active flag only: the key is what fee rules, ledgers and schemes store. */
  async update(id: string, data: UpdateFeeHeadInput, actorId: string) {
    const row = await db.feeHead.findUnique({ where: { id } });
    if (!row) throw err("Fee head not found", 404);
    if (row.isSystem && data.isActive === false) {
      throw err("Built-in fee heads cannot be deactivated; rename them instead", 422);
    }
    const updated = await db.feeHead.update({
      where: { id },
      data: {
        ...(data.label !== undefined && { label: data.label }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        updatedBy: actorId,
      },
    });
    return format(updated);
  }

  /**
   * Rejects keys that are not active heads of the school. `allowInactive`
   * lets an existing rule keep a head that has since been deactivated.
   */
  async assertKeys(keys: string[], allowInactive: string[] = []) {
    const unique = [...new Set(keys)];
    if (unique.length === 0) return;
    await this.ensureSystemHeads();
    const rows = await db.feeHead.findMany({ where: { key: { in: unique } }, select: { key: true, isActive: true } });
    const usable = new Set(
      rows.filter((r: any) => r.isActive || allowInactive.includes(r.key)).map((r: any) => r.key),
    );
    const unknown = unique.filter((k) => !usable.has(k));
    if (unknown.length > 0) {
      throw err(`Unknown or inactive fee head: ${unknown.join(", ")}`, 422);
    }
  }
}

export const feeHeadService = new FeeHeadService();
