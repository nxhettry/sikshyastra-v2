import { AccountSubType, AccountType, PartyType } from "@prisma/client";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { createServiceError } from "./service-error";
import type {
  CreatePurchaseBillInput,
  ListPurchaseBillsQuery,
  PurchaseBillLineInput,
} from "./purchase-bill.dto";
import { PurchaseBillRepo, purchaseBillRepo } from "./purchase-bill.repo";
import { GeneralLedgerRepo, generalLedgerRepo } from "./general-ledger.repo";
import { DEFAULT_CODES, GeneralLedgerService } from "./general-ledger.service";
import type { JournalInput } from "./general-ledger.dto";
import { InventoryRepo, inventoryRepo } from "./inventory.repo";
import { InventoryBatchRepo, inventoryBatchRepo } from "./inventory-batch.repo";
import { VendorService, vendorService } from "./vendor.service";

export class PurchaseBillService {
  constructor(
    private readonly repo: PurchaseBillRepo = purchaseBillRepo,
    private readonly glRepo: GeneralLedgerRepo = generalLedgerRepo,
    private readonly invRepo: InventoryRepo = inventoryRepo,
    private readonly batchRepo: InventoryBatchRepo = inventoryBatchRepo,
    private readonly vendors: VendorService = vendorService,
  ) {}

  async createPurchaseBill(userId: string | undefined, input: CreatePurchaseBillInput) {
    const vendor = await this.vendors.requireActiveVendor(input.vendorId);

    // Validate every line up front (active item / correct account type) before
    // touching anything, and compute each line's base amount.
    type ResolvedLine =
      | {
          kind: "INVENTORY";
          input: Extract<PurchaseBillLineInput, { lineType: "INVENTORY" }>;
          amount: number;
          stockAccountId: string;
          itemName: string;
        }
      | {
          kind: "EXPENSE";
          input: Extract<PurchaseBillLineInput, { lineType: "EXPENSE" }>;
          amount: number;
        };

    const resolvedLines: ResolvedLine[] = [];
    for (const line of input.lines) {
      if (line.lineType === "INVENTORY") {
        const item = await this.invRepo.findItemById(line.itemId);
        if (!item) {
          throw createServiceError(`Inventory item ${line.itemId} not found`, 400);
        }
        if (!item.isActive) {
          throw createServiceError(`Inventory item "${item.name}" is inactive`, 400);
        }
        resolvedLines.push({
          kind: "INVENTORY",
          input: line,
          amount: line.quantity * line.unitCost,
          stockAccountId: item.stockAccountId,
          itemName: item.name,
        });
      } else {
        const account = await this.glRepo.findAccountById(line.accountId);
        if (!account) {
          throw createServiceError(`Account ${line.accountId} not found`, 400);
        }
        const isFixedAsset =
          account.type === AccountType.ASSET && account.subType === AccountSubType.FIXED_ASSET;
        if (account.type !== AccountType.EXPENSE && !isFixedAsset) {
          throw createServiceError(
            `Account "${account.name}" must be an Expense or Fixed Asset account (got ${account.type}${account.subType ? `/${account.subType}` : ""})`,
            400,
          );
        }
        resolvedLines.push({ kind: "EXPENSE", input: line, amount: line.amount });
      }
    }

    const subTotal = resolvedLines.reduce((sum, l) => sum + l.amount, 0);
    if (subTotal <= 0) {
      throw createServiceError("Purchase bill total must be positive", 400);
    }
    const vatAmount = input.isVatBill
      ? Math.round(subTotal * (input.vatRate / 100) * 100) / 100
      : 0;
    const totalAmount = subTotal + vatAmount;

    // Resolve the payment side up front, same as inventory.receiveInventory.
    let apId: string | undefined;
    if (input.paymentMode === "CREDIT") {
      apId = await this.resolveAccountId(
        input.payableAccountId,
        DEFAULT_CODES.accountsPayable,
        "Accounts payable",
      );
    } else {
      if (!input.cashOrBankAccountId) {
        throw createServiceError(
          "cashOrBankAccountId is required when paymentMode is CASH",
          400,
        );
      }
      const cash = await this.glRepo.findAccountById(input.cashOrBankAccountId);
      if (!cash) throw createServiceError("Cash/Bank account not found", 400);
      if (cash.subType !== AccountSubType.CASH && cash.subType !== AccountSubType.BANK) {
        throw createServiceError(
          `Account "${cash.name}" must be a Cash or Bank account`,
          400,
        );
      }
    }

    let vatAccountId: string | undefined;
    if (input.isVatBill && vatAmount > 0) {
      vatAccountId = await this.resolveAccountId(
        input.vatAccountId,
        DEFAULT_CODES.vatInputCredit,
        "VAT Input Tax Credit",
      );
    }

    return prisma.$transaction(async (tx) => {
      const txGlRepo = new GeneralLedgerRepo(tx as any);
      const txGl = new GeneralLedgerService(txGlRepo);
      const txInvRepo = new InventoryRepo(tx as any);
      const txBatchRepo = new InventoryBatchRepo(tx as any);

      const billDate = new Date(input.billDate);
      const memo = input.memo ?? `Purchase bill ${input.billNumber} from ${vendor.name}`;

      const glLines: JournalInput["lines"] = [];
      for (const line of resolvedLines) {
        if (line.kind === "INVENTORY") {
          glLines.push({
            accountId: line.stockAccountId,
            debit: line.amount,
            credit: 0,
            description: `${line.itemName} × ${line.input.quantity} @ ${line.input.unitCost}`,
          });
        } else {
          glLines.push({
            accountId: line.input.accountId,
            debit: line.amount,
            credit: 0,
            description: line.input.description,
          });
        }
      }
      if (vatAccountId && vatAmount > 0) {
        glLines.push({
          accountId: vatAccountId,
          debit: vatAmount,
          credit: 0,
          description: `VAT @ ${input.vatRate}% on ${input.billNumber}`,
        });
      }
      glLines.push(
        input.paymentMode === "CREDIT"
          ? {
              accountId: apId as string,
              debit: 0,
              credit: totalAmount,
              partyType: PartyType.VENDOR,
              partyId: vendor.id,
              partyLabel: vendor.name,
            }
          : {
              accountId: input.cashOrBankAccountId as string,
              debit: 0,
              credit: totalAmount,
            },
      );

      const journalEntry = await txGl.createJournalEntry(userId, {
        voucherType: input.paymentMode === "CREDIT" ? "PUV" : "PV",
        date: input.billDate,
        memo,
        reference: input.reference,
        sourceType: "purchase_bill",
        lines: glLines,
      });

      // Per INVENTORY line: create the FIFO batch this receipt seeds, the
      // linked RECEIPT movement, and bump quantityOnHand. averageCost per
      // item is recomputed once per distinct item after all lines run.
      const lineRecords: {
        input: PurchaseBillLineInput;
        amount: number;
        movementId?: string;
      }[] = [];
      const touchedItemIds = new Set<string>();

      for (const line of resolvedLines) {
        if (line.kind === "EXPENSE") {
          lineRecords.push({ input: line.input, amount: line.amount });
          continue;
        }

        const batch = await txBatchRepo.createBatch({
          schoolId: getCurrentSchoolId(),
          itemId: line.input.itemId,
          batchNumber: line.input.batchNumber,
          vendorId: vendor.id,
          quantityReceived: line.input.quantity,
          quantityRemaining: line.input.quantity,
          unitCost: line.input.unitCost,
          expiryDate: line.input.expiryDate ? new Date(line.input.expiryDate) : undefined,
          receivedDate: billDate,
        });

        const movement = await txInvRepo.createMovement({
          schoolId: getCurrentSchoolId(),
          itemId: line.input.itemId,
          batchId: batch.id,
          type: "RECEIPT",
          quantity: line.input.quantity,
          unitCost: line.input.unitCost,
          totalValue: line.amount,
          journalEntryId: journalEntry.id,
          date: billDate,
          memo: `Purchase bill ${input.billNumber} — ${line.itemName}`,
          reference: input.billNumber,
          createdById: userId,
        });

        await tx.inventoryItem.update({
          where: { id: line.input.itemId },
          data: { quantityOnHand: { increment: line.input.quantity } },
        });
        touchedItemIds.add(line.input.itemId);

        lineRecords.push({ input: line.input, amount: line.amount, movementId: movement.id });
      }

      for (const itemId of touchedItemIds) {
        const newAverage = await txBatchRepo.computeAverageCost(itemId);
        await tx.inventoryItem.update({
          where: { id: itemId },
          data: { averageCost: newAverage },
        });
      }

      const purchaseBill = await tx.purchaseBill.create({
        data: {
          schoolId: getCurrentSchoolId(),
          billNumber: input.billNumber,
          vendorId: vendor.id,
          billDate,
          isVatBill: input.isVatBill,
          vatRate: input.vatRate,
          subTotal,
          vatAmount,
          totalAmount,
          paymentMode: input.paymentMode,
          cashOrBankAccountId: input.paymentMode === "CASH" ? input.cashOrBankAccountId : undefined,
          payableAccountId: input.paymentMode === "CREDIT" ? apId : undefined,
          vatAccountId,
          memo: input.memo,
          reference: input.reference,
          attachmentUrl: input.attachmentUrl,
          attachmentName: input.attachmentName,
          attachmentType: input.attachmentType,
          attachmentSize: input.attachmentSize,
          journalEntryId: journalEntry.id,
          createdById: userId,
          lines: {
            // schoolId omitted — PurchaseBillLine's FK to PurchaseBill is
            // composite ([schoolId, purchaseBillId]), so Prisma derives it
            // from the parent; see the note in general-ledger.service.ts's
            // createJournalEntry for why passing it here would break.
            create: lineRecords.map((record) =>
              record.input.lineType === "INVENTORY"
                ? {
                    lineType: "INVENTORY" as const,
                    itemId: record.input.itemId,
                    description: record.input.description,
                    quantity: record.input.quantity,
                    unitCost: record.input.unitCost,
                    amount: record.amount,
                    batchNumber: record.input.batchNumber,
                    expiryDate: record.input.expiryDate
                      ? new Date(record.input.expiryDate)
                      : undefined,
                    movementId: record.movementId,
                  }
                : {
                    lineType: "EXPENSE" as const,
                    accountId: record.input.accountId,
                    description: record.input.description,
                    unitCost: 0,
                    amount: record.amount,
                  },
            ),
          },
        },
        include: {
          vendor: { select: { id: true, name: true } },
          journalEntry: { select: { id: true, voucherNumber: true, voucherType: true } },
          lines: true,
        },
      });

      return { purchaseBill, journalEntry };
    });
  }

  async getPurchaseBill(id: string) {
    const bill = await this.repo.findBillById(id);
    if (!bill) throw createServiceError("Purchase bill not found", 404);
    return bill;
  }

  listPurchaseBills(query: ListPurchaseBillsQuery) {
    return this.repo.listBills({
      vendorId: query.vendorId,
      fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
      toDate: query.toDate ? new Date(query.toDate) : undefined,
    });
  }

  private async resolveAccountId(
    explicitId: string | undefined,
    defaultCode: string,
    label: string,
  ): Promise<string> {
    if (explicitId) {
      const account = await this.glRepo.findAccountById(explicitId);
      if (!account) {
        throw createServiceError(`${label} account ${explicitId} not found`, 400);
      }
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
}

export const purchaseBillService = new PurchaseBillService();
