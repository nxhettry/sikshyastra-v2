import { AccountSubType, AccountType } from "@prisma/client";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { createServiceError } from "./service-error";
import type {
  BulkAssetRow,
  CreateAssetInput,
  DisposeAssetInput,
  ListAssetsQuery,
  RunDepreciationInput,
} from "./asset.dto";
import { AssetRepo, assetRepo } from "./asset.repo";
import { GeneralLedgerRepo, generalLedgerRepo } from "./general-ledger.repo";
import { DEFAULT_CODES, GeneralLedgerService } from "./general-ledger.service";
import type { JournalInput } from "./general-ledger.dto";
import {
  BulkFieldError,
  buildNameLookup,
  checkMaxLength,
  countWithinFile,
  normalizeLookupKey,
  summarizeBulkRows,
} from "../../lib/bulk-upload-shared";

const round2 = (n: number) => Math.round(n * 100) / 100;

// Whole calendar months elapsed from `from` to `to` — e.g. Jan 15 -> Feb 15
// is exactly 1 month, Jan 15 -> Feb 10 is 0 (the day-of-month hasn't turned
// over yet).
function monthsElapsed(from: Date, to: Date): number {
  if (to <= from) return 0;
  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  if (to.getDate() < from.getDate()) months -= 1;
  return Math.max(0, months);
}

// Cumulative straight-line depreciation an asset should have accrued by
// `asOf`, capped at its depreciable base (cost - salvage) and useful life.
function accruedDepreciation(
  asset: { acquisitionDate: Date; cost: number; salvageValue: number; usefulLifeMonths: number },
  asOf: Date,
): number {
  const depreciableBase = asset.cost - asset.salvageValue;
  const monthlyRate = depreciableBase / asset.usefulLifeMonths;
  const elapsed = Math.min(monthsElapsed(asset.acquisitionDate, asOf), asset.usefulLifeMonths);
  return round2(monthlyRate * elapsed);
}

export class AssetService {
  constructor(
    private readonly repo: AssetRepo = assetRepo,
    private readonly glRepo: GeneralLedgerRepo = generalLedgerRepo,
  ) {}

  private async resolveAccountId(
    explicitId: string | undefined,
    defaultCode: string,
    label: string,
  ): Promise<string> {
    if (explicitId) {
      const account = await this.glRepo.findAccountById(explicitId);
      if (!account) throw createServiceError(`${label} account ${explicitId} not found`, 400);
      return account.id;
    }
    const account = await this.glRepo.findAccountByCode(defaultCode);
    if (!account) {
      throw createServiceError(
        `Default ${label} account (code ${defaultCode}) is missing — run "Load default chart" first`,
        400,
      );
    }
    return account.id;
  }

  async createAsset(userId: string | undefined, input: CreateAssetInput) {
    const existingTag = await this.repo.findAssetByTag(input.tag);
    if (existingTag) {
      throw createServiceError(`Asset tag "${input.tag}" is already in use`, 400);
    }

    const assetAccount = await this.glRepo.findAccountById(input.assetAccountId);
    if (!assetAccount) throw createServiceError("Asset account not found", 400);
    if (assetAccount.type !== AccountType.ASSET || assetAccount.subType !== AccountSubType.FIXED_ASSET) {
      throw createServiceError(
        `Account "${assetAccount.name}" must be a Fixed Asset account`,
        400,
      );
    }

    const depreciationAccount = await this.glRepo.findAccountById(input.depreciationAccountId);
    if (!depreciationAccount) throw createServiceError("Depreciation account not found", 400);
    if (
      depreciationAccount.type !== AccountType.EXPENSE ||
      depreciationAccount.subType !== AccountSubType.DEPRECIATION
    ) {
      throw createServiceError(
        `Account "${depreciationAccount.name}" must be a Depreciation expense account`,
        400,
      );
    }

    if (input.cashOrBankAccountId) {
      const cash = await this.glRepo.findAccountById(input.cashOrBankAccountId);
      if (!cash) throw createServiceError("Cash/Bank account not found", 400);
      if (cash.subType !== AccountSubType.CASH && cash.subType !== AccountSubType.BANK) {
        throw createServiceError(`Account "${cash.name}" must be a Cash or Bank account`, 400);
      }
    }

    const schoolId = getCurrentSchoolId();
    const acquisitionDate = new Date(input.acquisitionDate);

    return prisma.$transaction(async (tx) => {
      const txGlRepo = new GeneralLedgerRepo(tx as unknown as typeof prisma);
      const txGl = new GeneralLedgerService(txGlRepo);

      let journalEntryId: string | undefined;
      if (input.cashOrBankAccountId) {
        const journalEntry = await txGl.createJournalEntry(userId, {
          voucherType: "JV",
          date: input.acquisitionDate,
          memo: input.memo ?? `Asset acquisition — ${input.name} (${input.tag})`,
          reference: input.reference,
          sourceType: "asset_acquisition",
          lines: [
            {
              accountId: input.assetAccountId,
              debit: input.cost,
              credit: 0,
              description: `${input.name} (${input.tag})`,
            },
            { accountId: input.cashOrBankAccountId, debit: 0, credit: input.cost },
          ],
        });
        journalEntryId = journalEntry.id;
      }

      return tx.asset.create({
        data: {
          schoolId,
          tag: input.tag,
          name: input.name,
          category: input.category,
          location: input.location,
          serialNumber: input.serialNumber,
          acquisitionDate,
          cost: input.cost,
          salvageValue: input.salvageValue,
          usefulLifeMonths: input.usefulLifeMonths,
          notes: input.notes,
          assetAccountId: input.assetAccountId,
          depreciationAccountId: input.depreciationAccountId,
          acquisitionJournalEntryId: journalEntryId,
          createdById: userId,
        },
        include: {
          assetAccount: { select: { id: true, name: true, code: true } },
          depreciationAccount: { select: { id: true, name: true, code: true } },
          acquisitionJournalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
        },
      });
    });
  }

  async getAsset(id: string) {
    const asset = await this.repo.findAssetById(id);
    if (!asset) throw createServiceError("Asset not found", 404);
    const depreciationEntries = await this.repo.listDepreciationEntriesForAsset(id);
    const accumulatedDepreciation = round2(
      depreciationEntries.reduce((sum, entry) => sum + entry.amount, 0),
    );
    return {
      ...asset,
      depreciationEntries,
      accumulatedDepreciation,
      bookValue: round2(asset.cost - accumulatedDepreciation),
    };
  }

  async listAssets(query: ListAssetsQuery) {
    const assets = await this.repo.listAssets(query);
    const sums = await this.repo.sumDepreciationForAssets(assets.map((a) => a.id));
    const accumulatedByAsset = new Map(sums.map((s) => [s.assetId, s._sum.amount ?? 0]));
    return assets.map((asset) => {
      const accumulatedDepreciation = round2(accumulatedByAsset.get(asset.id) ?? 0);
      return {
        ...asset,
        accumulatedDepreciation,
        bookValue: round2(asset.cost - accumulatedDepreciation),
      };
    });
  }

  /**
   * Posts one JV covering every active asset's straight-line depreciation
   * accrued up to `asOfDate`, but only the delta over what's already been
   * posted (see AssetDepreciationEntry) — safe to re-run for the same or a
   * later date at any time.
   */
  async runDepreciation(userId: string | undefined, input: RunDepreciationInput) {
    const asOfDate = new Date(input.asOfDate);
    const schoolId = getCurrentSchoolId();

    const activeAssets = await this.repo.listActiveAssets();
    const eligible = activeAssets.filter((a) => a.acquisitionDate <= asOfDate);
    if (eligible.length === 0) {
      throw createServiceError("No active assets are eligible for depreciation as of this date", 400);
    }

    const sums = await this.repo.sumDepreciationForAssets(eligible.map((a) => a.id));
    const alreadyPostedByAsset = new Map(sums.map((s) => [s.assetId, s._sum.amount ?? 0]));

    const toPost = eligible
      .map((asset) => {
        const totalDue = accruedDepreciation(asset, asOfDate);
        const alreadyPosted = alreadyPostedByAsset.get(asset.id) ?? 0;
        return { asset, delta: round2(totalDue - alreadyPosted) };
      })
      .filter(({ delta }) => delta > 0.01);

    if (toPost.length === 0) {
      throw createServiceError(
        "Depreciation for this period has already been posted for every active asset",
        400,
      );
    }

    const accumulatedDeprAccountId = await this.resolveAccountId(
      undefined,
      DEFAULT_CODES.accumulatedDepreciation,
      "Accumulated Depreciation",
    );

    return prisma.$transaction(async (tx) => {
      const txGlRepo = new GeneralLedgerRepo(tx as unknown as typeof prisma);
      const txGl = new GeneralLedgerService(txGlRepo);

      const totalDelta = round2(toPost.reduce((sum, { delta }) => sum + delta, 0));
      const lines: JournalInput["lines"] = toPost.map(({ asset, delta }) => ({
        accountId: asset.depreciationAccountId,
        debit: delta,
        credit: 0,
        description: `${asset.name} (${asset.tag})`,
      }));
      lines.push({
        accountId: accumulatedDeprAccountId,
        debit: 0,
        credit: totalDelta,
        description: `Depreciation as of ${input.asOfDate}`,
      });

      const journalEntry = await txGl.createJournalEntry(userId, {
        voucherType: "JV",
        date: input.asOfDate,
        memo: input.memo ?? `Depreciation run as of ${input.asOfDate}`,
        sourceType: "asset_depreciation_run",
        lines,
      });

      await tx.assetDepreciationEntry.createMany({
        data: toPost.map(({ asset, delta }) => ({
          schoolId,
          assetId: asset.id,
          periodEnd: asOfDate,
          amount: delta,
          journalEntryId: journalEntry.id,
          createdById: userId,
        })),
      });

      return { journalEntry, postedCount: toPost.length, totalAmount: totalDelta };
    });
  }

  async disposeAsset(userId: string | undefined, id: string, input: DisposeAssetInput) {
    const asset = await this.repo.findAssetById(id);
    if (!asset) throw createServiceError("Asset not found", 404);
    if (asset.status === "DISPOSED") throw createServiceError("Asset is already disposed", 400);

    const disposalDate = new Date(input.disposalDate);
    if (disposalDate < asset.acquisitionDate) {
      throw createServiceError("Disposal date cannot be before the acquisition date", 400);
    }

    if (input.proceeds > 0) {
      const cash = await this.glRepo.findAccountById(input.cashOrBankAccountId as string);
      if (!cash) throw createServiceError("Cash/Bank account not found", 400);
      if (cash.subType !== AccountSubType.CASH && cash.subType !== AccountSubType.BANK) {
        throw createServiceError(`Account "${cash.name}" must be a Cash or Bank account`, 400);
      }
    }

    const accumulatedDeprAccountId = await this.resolveAccountId(
      undefined,
      DEFAULT_CODES.accumulatedDepreciation,
      "Accumulated Depreciation",
    );
    const gainAccountId = await this.resolveAccountId(
      undefined,
      DEFAULT_CODES.gainOnAssetDisposal,
      "Gain on Disposal",
    );
    const lossAccountId = await this.resolveAccountId(
      undefined,
      DEFAULT_CODES.lossOnAssetDisposal,
      "Loss on Disposal",
    );

    const schoolId = getCurrentSchoolId();

    return prisma.$transaction(async (tx) => {
      const txGlRepo = new GeneralLedgerRepo(tx as unknown as typeof prisma);
      const txGl = new GeneralLedgerService(txGlRepo);

      // Catch up depreciation to the disposal date first, in the same
      // transaction, so the gain/loss below is computed against an
      // up-to-date book value and nothing depreciates after disposal.
      const priorSumResult = await tx.assetDepreciationEntry.aggregate({
        where: { assetId: id },
        _sum: { amount: true },
      });
      let accumulatedDepreciation = priorSumResult._sum.amount ?? 0;
      const catchUp = round2(accruedDepreciation(asset, disposalDate) - accumulatedDepreciation);
      if (catchUp > 0.01) {
        const catchUpEntry = await txGl.createJournalEntry(userId, {
          voucherType: "JV",
          date: input.disposalDate,
          memo: `Depreciation catch-up to disposal — ${asset.name} (${asset.tag})`,
          sourceType: "asset_depreciation_run",
          lines: [
            {
              accountId: asset.depreciationAccountId,
              debit: catchUp,
              credit: 0,
              description: `${asset.name} (${asset.tag})`,
            },
            { accountId: accumulatedDeprAccountId, debit: 0, credit: catchUp },
          ],
        });
        await tx.assetDepreciationEntry.create({
          data: {
            schoolId,
            assetId: id,
            periodEnd: disposalDate,
            amount: catchUp,
            journalEntryId: catchUpEntry.id,
            createdById: userId,
          },
        });
        accumulatedDepreciation = round2(accumulatedDepreciation + catchUp);
      }

      const bookValue = round2(asset.cost - accumulatedDepreciation);
      const gainLoss = round2(input.proceeds - bookValue);

      const lines: JournalInput["lines"] = [
        {
          accountId: accumulatedDeprAccountId,
          debit: accumulatedDepreciation,
          credit: 0,
          description: `${asset.name} (${asset.tag}) — accumulated depreciation removed`,
        },
      ];
      if (input.proceeds > 0) {
        lines.push({ accountId: input.cashOrBankAccountId as string, debit: input.proceeds, credit: 0 });
      }
      if (gainLoss > 0.01) {
        lines.push({
          accountId: gainAccountId,
          debit: 0,
          credit: gainLoss,
          description: `Gain on disposal of ${asset.tag}`,
        });
      } else if (gainLoss < -0.01) {
        lines.push({
          accountId: lossAccountId,
          debit: -gainLoss,
          credit: 0,
          description: `Loss on disposal of ${asset.tag}`,
        });
      }
      lines.push({
        accountId: asset.assetAccountId,
        debit: 0,
        credit: asset.cost,
        description: `${asset.name} (${asset.tag}) — disposed`,
      });

      const disposalJournalEntry = await txGl.createJournalEntry(userId, {
        voucherType: "JV",
        date: input.disposalDate,
        memo: input.memo ?? `Disposal of asset ${asset.name} (${asset.tag})`,
        sourceType: "asset_disposal",
        lines,
      });

      return tx.asset.update({
        where: { id },
        data: {
          status: "DISPOSED",
          disposalDate,
          disposalProceeds: input.proceeds,
          disposalJournalEntryId: disposalJournalEntry.id,
        },
        include: {
          assetAccount: { select: { id: true, name: true, code: true } },
          depreciationAccount: { select: { id: true, name: true, code: true } },
          disposalJournalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
        },
      });
    });
  }

  // ---------------------------------------------------------------------
  // Bulk import — register-only (no acquisition JV), see bulkAssetRowSchema.
  // ---------------------------------------------------------------------

  private async validateAssetRowsInternal(rows: BulkAssetRow[]) {
    const tags = rows.map((r) => r.tag).filter((t): t is string => Boolean(t));
    const [existingAssets, accounts] = await Promise.all([
      this.repo.findAssetsByTags(tags),
      this.glRepo.listAccounts({ activeOnly: true }),
    ]);

    const existingTags = new Set(existingAssets.map((a) => a.tag));
    const fixedAssetAccountByName = buildNameLookup(
      accounts.filter((a) => a.subType === AccountSubType.FIXED_ASSET),
      (a) => a.name,
    );
    const fixedAssetAccountByCode = buildNameLookup(
      accounts.filter((a) => a.subType === AccountSubType.FIXED_ASSET),
      (a) => a.code,
    );
    const depreciationAccountByName = buildNameLookup(
      accounts.filter((a) => a.subType === AccountSubType.DEPRECIATION),
      (a) => a.name,
    );
    const depreciationAccountByCode = buildNameLookup(
      accounts.filter((a) => a.subType === AccountSubType.DEPRECIATION),
      (a) => a.code,
    );
    const tagCounts = countWithinFile(rows, (r) => r.tag);

    const resultRows = rows.map((row) => {
      const errors: BulkFieldError[] = [];

      const tag = row.tag;
      if (!tag) {
        errors.push({ field: "tag", message: "Asset tag is required" });
      } else {
        checkMaxLength(errors, "tag", "Asset tag", tag, 60);
        if (existingTags.has(tag)) errors.push({ field: "tag", message: `Asset tag "${tag}" is already in use` });
        if ((tagCounts.get(tag.toLowerCase()) || 0) > 1) {
          errors.push({ field: "tag", message: "Asset tag is duplicated within this upload" });
        }
      }

      const name = row.name;
      if (!name || name.length < 2) errors.push({ field: "name", message: "Name is required (min 2 characters)" });
      checkMaxLength(errors, "name", "Name", name, 160);

      const category = row.category;
      if (!category) errors.push({ field: "category", message: "Category is required" });
      checkMaxLength(errors, "category", "Category", category, 80);

      checkMaxLength(errors, "location", "Location", row.location, 120);
      checkMaxLength(errors, "serialNumber", "Serial number", row.serialNumber, 120);
      checkMaxLength(errors, "notes", "Notes", row.notes, 1000);

      let acquisitionDate: Date | null = null;
      if (!row.acquisitionDate) {
        errors.push({ field: "acquisitionDate", message: "Acquisition date is required" });
      } else if (!/^(\d{4})-(\d{2})-(\d{2})$/.test(row.acquisitionDate)) {
        errors.push({ field: "acquisitionDate", message: "Acquisition date must be in YYYY-MM-DD format" });
      } else {
        const parsed = new Date(`${row.acquisitionDate}T00:00:00.000Z`);
        if (Number.isNaN(parsed.getTime())) {
          errors.push({ field: "acquisitionDate", message: "Acquisition date is not a valid date" });
        } else {
          acquisitionDate = parsed;
        }
      }

      let cost: number | null = null;
      if (!row.cost) {
        errors.push({ field: "cost", message: "Cost is required" });
      } else {
        const parsed = Number(row.cost);
        if (!Number.isFinite(parsed) || parsed <= 0) {
          errors.push({ field: "cost", message: "Cost must be a positive number" });
        } else {
          cost = parsed;
        }
      }

      let salvageValue = 0;
      if (row.salvageValue) {
        const parsed = Number(row.salvageValue);
        if (!Number.isFinite(parsed) || parsed < 0) {
          errors.push({ field: "salvageValue", message: "Salvage value must be zero or a positive number" });
        } else {
          salvageValue = parsed;
        }
      }
      if (cost !== null && salvageValue >= cost) {
        errors.push({ field: "salvageValue", message: "Salvage value must be less than cost" });
      }

      let usefulLifeMonths: number | null = null;
      if (!row.usefulLifeMonths) {
        errors.push({ field: "usefulLifeMonths", message: "Useful life (months) is required" });
      } else {
        const parsed = Number(row.usefulLifeMonths);
        if (!Number.isInteger(parsed) || parsed <= 0) {
          errors.push({ field: "usefulLifeMonths", message: "Useful life must be a positive whole number of months" });
        } else {
          usefulLifeMonths = parsed;
        }
      }

      let assetAccountId: string | null = null;
      let assetAccountName: string | null = null;
      if (!row.assetAccountName) {
        errors.push({ field: "assetAccountName", message: "Fixed Asset account is required" });
      } else {
        const key = normalizeLookupKey(row.assetAccountName);
        const match = fixedAssetAccountByName.get(key) ?? fixedAssetAccountByCode.get(key);
        if (!match) {
          errors.push({
            field: "assetAccountName",
            message: `Fixed Asset account "${row.assetAccountName}" was not found`,
          });
        } else {
          assetAccountId = match.id;
          assetAccountName = match.name;
        }
      }

      let depreciationAccountId: string | null = null;
      let depreciationAccountName: string | null = null;
      if (!row.depreciationAccountName) {
        errors.push({ field: "depreciationAccountName", message: "Depreciation account is required" });
      } else {
        const key = normalizeLookupKey(row.depreciationAccountName);
        const match = depreciationAccountByName.get(key) ?? depreciationAccountByCode.get(key);
        if (!match) {
          errors.push({
            field: "depreciationAccountName",
            message: `Depreciation account "${row.depreciationAccountName}" was not found`,
          });
        } else {
          depreciationAccountId = match.id;
          depreciationAccountName = match.name;
        }
      }

      const valid = errors.length === 0;
      return {
        rowNumber: row.rowNumber,
        valid,
        errors,
        preview: {
          tag: tag ?? null,
          name: name ?? null,
          category: category ?? null,
          cost: row.cost ?? null,
          assetAccountName: assetAccountName ?? row.assetAccountName ?? null,
        },
        resolved: valid
          ? {
              tag: tag as string,
              name: (name as string).trim(),
              category: (category as string).trim(),
              location: row.location?.trim() || null,
              serialNumber: row.serialNumber?.trim() || null,
              notes: row.notes?.trim() || null,
              acquisitionDate: acquisitionDate as Date,
              cost: cost as number,
              salvageValue,
              usefulLifeMonths: usefulLifeMonths as number,
              assetAccountId: assetAccountId as string,
              depreciationAccountId: depreciationAccountId as string,
            }
          : null,
      };
    });

    return { rows: resultRows, summary: summarizeBulkRows(resultRows) };
  }

  async bulkValidateAssets(rows: BulkAssetRow[]) {
    const result = await this.validateAssetRowsInternal(rows);
    return {
      rows: result.rows.map(({ resolved: _resolved, ...rest }) => rest),
      summary: result.summary,
    };
  }

  async bulkCommitAssets(userId: string | undefined, rows: BulkAssetRow[]) {
    const result = await this.validateAssetRowsInternal(rows);
    if (result.summary.invalid > 0) {
      throw createServiceError(
        "Some rows are still invalid — fix them and re-upload before importing",
        400,
      );
    }

    const schoolId = getCurrentSchoolId();
    const resolvedByRow = new Map(result.rows.map((r) => [r.rowNumber, r.resolved!]));

    try {
      await prisma.$transaction(async (tx) => {
        await tx.asset.createMany({
          data: rows.map((row) => {
            const resolved = resolvedByRow.get(row.rowNumber)!;
            return {
              schoolId,
              tag: resolved.tag,
              name: resolved.name,
              category: resolved.category,
              location: resolved.location,
              serialNumber: resolved.serialNumber,
              acquisitionDate: resolved.acquisitionDate,
              cost: resolved.cost,
              salvageValue: resolved.salvageValue,
              usefulLifeMonths: resolved.usefulLifeMonths,
              notes: resolved.notes,
              assetAccountId: resolved.assetAccountId,
              depreciationAccountId: resolved.depreciationAccountId,
              createdById: userId,
            };
          }),
        });
      });
    } catch (error: any) {
      if (error?.code === "P2002") {
        throw createServiceError(
          "One or more asset tags were just taken by another import — re-upload the file to re-check it",
          409,
        );
      }
      throw error;
    }

    return { created: rows.length };
  }
}

export const assetService = new AssetService();
