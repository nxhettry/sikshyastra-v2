import { z } from "zod";
import { bulkCell } from "../../lib/bulk-upload-shared";

export const createAssetSchema = z
  .object({
    tag: z.string().min(1),
    name: z.string().min(1),
    category: z.string().min(1),
    location: z.string().optional(),
    serialNumber: z.string().optional(),
    acquisitionDate: z.string().min(1),
    cost: z.number().positive(),
    salvageValue: z.number().nonnegative().default(0),
    usefulLifeMonths: z.number().int().positive(),
    notes: z.string().optional(),
    assetAccountId: z.string().uuid(),
    depreciationAccountId: z.string().uuid(),
    // Omit to register an asset whose acquisition cost was already posted
    // elsewhere (a Purchase Bill / Expense Entry line, or an opening
    // balance) — no new JV is created and acquisitionJournalEntryId stays
    // null. Provide it to have this endpoint post the acquisition JV itself.
    cashOrBankAccountId: z.string().uuid().optional(),
    memo: z.string().optional(),
    reference: z.string().optional(),
  })
  .refine((d) => d.salvageValue < d.cost, {
    message: "Salvage value must be less than cost",
    path: ["salvageValue"],
  });

export const listAssetsQuerySchema = z.object({
  status: z.enum(["ACTIVE", "DISPOSED"]).optional(),
  category: z.string().optional(),
  search: z.string().optional(),
});

export const runDepreciationSchema = z.object({
  asOfDate: z.string().min(1),
  memo: z.string().optional(),
});

export const disposeAssetSchema = z
  .object({
    disposalDate: z.string().min(1),
    proceeds: z.number().nonnegative().default(0),
    cashOrBankAccountId: z.string().uuid().optional(),
    memo: z.string().optional(),
  })
  .refine((d) => d.proceeds === 0 || !!d.cashOrBankAccountId, {
    message: "cashOrBankAccountId is required when proceeds are received",
    path: ["cashOrBankAccountId"],
  });

export type CreateAssetInput = z.infer<typeof createAssetSchema>;
export type ListAssetsQuery = z.infer<typeof listAssetsQuerySchema>;
export type RunDepreciationInput = z.infer<typeof runDepreciationSchema>;
export type DisposeAssetInput = z.infer<typeof disposeAssetSchema>;

// Bulk import — registers assets for tracking/depreciation only (no
// acquisition JV, mirroring "Omit cashOrBankAccountId" above), since a bulk
// import is for a school's already-owned asset base rather than a fresh
// purchase. assetAccountName/depreciationAccountName are resolved by name
// against the Fixed Asset / Depreciation chart-of-accounts subtypes.
export const bulkAssetRowSchema = z.object({
  rowNumber: z.coerce.number().int().min(1),
  tag: bulkCell,
  name: bulkCell,
  category: bulkCell,
  location: bulkCell,
  serialNumber: bulkCell,
  acquisitionDate: bulkCell,
  cost: bulkCell,
  salvageValue: bulkCell,
  usefulLifeMonths: bulkCell,
  notes: bulkCell,
  assetAccountName: bulkCell,
  depreciationAccountName: bulkCell,
});
export type BulkAssetRow = z.infer<typeof bulkAssetRowSchema>;

export const bulkAssetRowsSchema = z.object({
  rows: z.array(bulkAssetRowSchema).min(1).max(1000),
});
