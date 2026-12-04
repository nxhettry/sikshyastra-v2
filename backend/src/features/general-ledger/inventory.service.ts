import { AccountSubType, AccountType, PartyType } from "@prisma/client";
import prisma from "../../lib/prisma";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import type {
  AdjustInventoryInput,
  InventoryItemInput,
  InventoryItemUpdateInput,
  ListInventoryItemsQuery,
  ListMovementsQuery,
  ReceiveInventoryInput,
} from "./inventory.dto";
import { InventoryRepo, inventoryRepo } from "./inventory.repo";
import { InventoryBatchRepo, inventoryBatchRepo } from "./inventory-batch.repo";
import { GeneralLedgerRepo, generalLedgerRepo } from "./general-ledger.repo";
import { GeneralLedgerService } from "./general-ledger.service";
import { createServiceError } from "./service-error";
import { VendorService, vendorService } from "./vendor.service";

export class InventoryService {
  constructor(
    private readonly repo: InventoryRepo = inventoryRepo,
    private readonly glRepo: GeneralLedgerRepo = generalLedgerRepo,
    private readonly batchRepo: InventoryBatchRepo = inventoryBatchRepo,
    private readonly vendors: VendorService = vendorService,
  ) {}

  private get gl() {
    return new GeneralLedgerService(this.glRepo);
  }

  // ---------------------------------------------------------------------------
  // Item CRUD
  // ---------------------------------------------------------------------------

  async createItem(input: InventoryItemInput) {
    const existing = await this.repo.findItemByCode(input.code);
    if (existing) {
      throw createServiceError("Inventory item code already exists", 400);
    }
    await this.assertAccount(input.stockAccountId, AccountType.ASSET, "Stock");
    await this.assertAccount(input.cogsAccountId, AccountType.EXPENSE, "COGS");
    await this.assertAccount(
      input.salesAccountId,
      AccountType.INCOME,
      "Sales",
    );

    return this.repo.createItem({
      schoolId: getCurrentSchoolId(),
      code: input.code,
      name: input.name,
      nameNp: input.nameNp,
      description: input.description,
      unitOfMeasure: input.unitOfMeasure,
      stockAccountId: input.stockAccountId,
      cogsAccountId: input.cogsAccountId,
      salesAccountId: input.salesAccountId,
      reorderLevel: input.reorderLevel,
      isActive: input.isActive ?? true,
      quantityOnHand: input.openingQuantity ?? 0,
      averageCost: input.openingAverageCost ?? 0,
    });
  }

  async updateItem(id: string, input: InventoryItemUpdateInput) {
    const existing = await this.repo.findItemById(id);
    if (!existing) {
      throw createServiceError("Inventory item not found", 404);
    }
    if (input.code && input.code !== existing.code) {
      const conflict = await this.repo.findItemByCode(input.code, id);
      if (conflict) {
        throw createServiceError("Inventory item code already exists", 400);
      }
    }
    if (input.stockAccountId) {
      await this.assertAccount(input.stockAccountId, AccountType.ASSET, "Stock");
    }
    if (input.cogsAccountId) {
      await this.assertAccount(input.cogsAccountId, AccountType.EXPENSE, "COGS");
    }
    if (input.salesAccountId) {
      await this.assertAccount(
        input.salesAccountId,
        AccountType.INCOME,
        "Sales",
      );
    }

    return this.repo.updateItem(id, input);
  }

  async deleteItem(id: string) {
    const existing = await this.repo.findItemById(id);
    if (!existing) {
      throw createServiceError("Inventory item not found", 404);
    }
    const hasMovements = await this.repo.countMovementsForItem(id);
    if (hasMovements > 0) {
      throw createServiceError(
        "Item has movement history — mark inactive instead of deleting",
        400,
      );
    }
    await this.repo.deleteItem(id);
    return { message: "Inventory item deleted" };
  }

  async getItem(id: string) {
    const item = await this.repo.findItemById(id);
    if (!item) throw createServiceError("Inventory item not found", 404);
    return item;
  }

  listItems(query: ListInventoryItemsQuery) {
    return this.repo.listItems({ activeOnly: query.activeOnly === "true" });
  }

  // ---------------------------------------------------------------------------
  // Stock movements
  // ---------------------------------------------------------------------------

  async receiveInventory(userId: string | undefined, input: ReceiveInventoryInput) {
    const item = await this.repo.findItemById(input.itemId);
    if (!item) throw createServiceError("Inventory item not found", 404);
    if (!item.isActive) {
      throw createServiceError("Inventory item is inactive", 400);
    }

    const totalValue = input.quantity * input.unitCost;

    let vendor: { id: string; name: string } | null = null;
    if (input.paymentMode === "CREDIT") {
      if (!input.vendorId) {
        throw createServiceError(
          "vendorId is required when paymentMode is CREDIT",
          400,
        );
      }
      vendor = await this.vendors.requireActiveVendor(input.vendorId);
    } else {
      if (!input.cashOrBankAccountId) {
        throw createServiceError(
          "cashOrBankAccountId is required when paymentMode is CASH",
          400,
        );
      }
      const cash = await this.glRepo.findAccountById(input.cashOrBankAccountId);
      if (!cash) throw createServiceError("Cash/Bank account not found", 400);
      if (
        cash.subType !== AccountSubType.CASH &&
        cash.subType !== AccountSubType.BANK
      ) {
        throw createServiceError(
          `Account "${cash.name}" must be a Cash or Bank account`,
          400,
        );
      }
      if (input.vendorId) {
        // Optional on a cash receipt — pure batch traceability, no AP party tag.
        vendor = await this.vendors.requireActiveVendor(input.vendorId);
      }
    }

    return prisma.$transaction(async (tx) => {
      const txInventoryRepo = new InventoryRepo(tx as any);
      const txGlRepo = new GeneralLedgerRepo(tx as any);
      const txGl = new GeneralLedgerService(txGlRepo);
      const txBatchRepo = new InventoryBatchRepo(tx as any);

      // Build the GL recipe: DR stock account / CR AP|Cash.
      const apId = input.paymentMode === "CREDIT"
        ? await this.resolveApAccountId(txGlRepo, input.payableAccountId)
        : null;

      const journalEntry = await txGl.createJournalEntry(userId, {
        voucherType: input.paymentMode === "CREDIT" ? "PUV" : "PV",
        date: input.date,
        memo: input.memo ?? `Stock received: ${item.name}`,
        reference: input.reference,
        lines: [
          {
            accountId: item.stockAccountId,
            debit: totalValue,
            credit: 0,
            description: `${item.name} × ${input.quantity} @ ${input.unitCost}`,
          },
          input.paymentMode === "CREDIT"
            ? {
                accountId: apId as string,
                debit: 0,
                credit: totalValue,
                partyType: PartyType.VENDOR,
                partyId: (vendor as { id: string; name: string }).id,
                partyLabel: (vendor as { id: string; name: string }).name,
              }
            : {
                accountId: input.cashOrBankAccountId as string,
                debit: 0,
                credit: totalValue,
              },
        ],
      });

      const batch = await txBatchRepo.createBatch({
        schoolId: getCurrentSchoolId(),
        itemId: item.id,
        batchNumber: input.batchNumber,
        vendorId: vendor?.id,
        quantityReceived: input.quantity,
        quantityRemaining: input.quantity,
        unitCost: input.unitCost,
        expiryDate: input.expiryDate ? new Date(input.expiryDate) : undefined,
        receivedDate: input.date ? new Date(input.date) : new Date(),
      });

      const movement = await txInventoryRepo.createMovement({
        schoolId: getCurrentSchoolId(),
        itemId: item.id,
        batchId: batch.id,
        type: "RECEIPT",
        quantity: input.quantity,
        unitCost: input.unitCost,
        totalValue,
        journalEntryId: journalEntry.id,
        date: input.date ? new Date(input.date) : new Date(),
        memo: input.memo,
        reference: input.reference,
        createdById: userId,
      });

      const newAverage = await txBatchRepo.computeAverageCost(item.id);
      await tx.inventoryItem.update({
        where: { id: item.id },
        data: {
          quantityOnHand: { increment: input.quantity },
          averageCost: newAverage,
        },
      });

      return { journalEntry, movement, batch };
    });
  }

  async adjustInventory(userId: string | undefined, input: AdjustInventoryInput) {
    const item = await this.repo.findItemById(input.itemId);
    if (!item) throw createServiceError("Inventory item not found", 404);

    const signedQty = input.quantityDelta;

    // Found stock credits an income account (stock materialized from nowhere);
    // shrinkage/write-off debits an expense account. Same recipe as every
    // sibling posting path (receiveInventory, purchase bills, expense entries),
    // just direction-dependent since adjustInventory can go either way.
    const offset = await this.assertAccount(
      input.offsetAccountId,
      signedQty > 0 ? AccountType.INCOME : AccountType.EXPENSE,
      signedQty > 0 ? "Found-stock offset" : "Shrinkage/write-off offset",
    );

    return prisma.$transaction(async (tx) => {
      const txInventoryRepo = new InventoryRepo(tx as any);
      const txGlRepo = new GeneralLedgerRepo(tx as any);
      const txGl = new GeneralLedgerService(txGlRepo);
      const txBatchRepo = new InventoryBatchRepo(tx as any);

      // signedQty > 0 → stock found: seed a brand-new FIFO batch at the given
      // (or current derived average) cost.
      // signedQty < 0 → shrinkage: consume existing batches oldest-first, same
      // as an ISSUE, so the value written off matches their real cost.
      let totalValue: number;
      let batchTouches: { batchId: string; quantity: number; unitCost: number }[];

      if (signedQty > 0) {
        const unitCost = input.unitCost ?? (await txBatchRepo.computeAverageCost(item.id));
        totalValue = signedQty * unitCost;
        if (totalValue <= 0) {
          throw createServiceError(
            "Adjustment has zero value — supply a unitCost for found stock, or use Receive Stock / a Purchase Bill to record it with a cost",
            400,
          );
        }
        const batch = await txBatchRepo.createBatch({
          schoolId: getCurrentSchoolId(),
          itemId: item.id,
          batchNumber: input.batchNumber ?? `ADJ-${new Date().toISOString().slice(0, 10)}`,
          quantityReceived: signedQty,
          quantityRemaining: signedQty,
          unitCost,
          receivedDate: input.date ? new Date(input.date) : new Date(),
        });
        batchTouches = [{ batchId: batch.id, quantity: signedQty, unitCost }];
      } else {
        const quantityNeeded = Math.abs(signedQty);
        const fifo = await txBatchRepo.consumeFifo(item.id, quantityNeeded);
        if (fifo.shortfall > 0.0001) {
          throw createServiceError(
            `Insufficient tracked batch stock for "${item.name}" — ${fifo.shortfall} unit(s) short of what its batches can cover. Inventory batches are out of sync with quantityOnHand; reconcile before adjusting.`,
            400,
          );
        }
        totalValue = fifo.totalCost;
        if (totalValue <= 0) {
          throw createServiceError("Adjustment has zero value", 400);
        }
        batchTouches = fifo.consumed;
      }

      const stockLine = {
        accountId: item.stockAccountId,
        debit: signedQty > 0 ? totalValue : 0,
        credit: signedQty < 0 ? totalValue : 0,
        description: `Stock adjustment: ${item.name} ${signedQty > 0 ? "+" : ""}${signedQty}`,
      };
      const offsetLine = {
        accountId: offset.id,
        debit: signedQty < 0 ? totalValue : 0,
        credit: signedQty > 0 ? totalValue : 0,
      };

      const journalEntry = await txGl.createJournalEntry(userId, {
        voucherType: "JV",
        date: input.date,
        memo: input.memo ?? `Stock adjustment: ${item.name}`,
        reference: input.reference,
        lines: [stockLine, offsetLine],
      });

      // One ADJUST movement per batch touched (found stock is always a single
      // new batch; shrinkage may span several oldest-first FIFO batches).
      const movements = [];
      for (const touch of batchTouches) {
        const qty = signedQty > 0 ? touch.quantity : -touch.quantity;
        movements.push(
          await txInventoryRepo.createMovement({
            schoolId: getCurrentSchoolId(),
            itemId: item.id,
            batchId: touch.batchId,
            type: "ADJUST",
            quantity: qty,
            unitCost: touch.unitCost,
            totalValue: qty * touch.unitCost,
            journalEntryId: journalEntry.id,
            date: input.date ? new Date(input.date) : new Date(),
            memo: input.memo,
            reference: input.reference,
            createdById: userId,
          }),
        );
      }

      const newAverage = await txBatchRepo.computeAverageCost(item.id);
      await tx.inventoryItem.update({
        where: { id: item.id },
        data: {
          quantityOnHand: { increment: signedQty },
          averageCost: newAverage,
        },
      });

      return { journalEntry, movements };
    });
  }

  listMovements(itemId: string, query: ListMovementsQuery) {
    return this.repo.listMovements(itemId, {
      fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
      toDate: query.toDate ? new Date(query.toDate) : undefined,
    });
  }

  async listBatches(itemId: string) {
    const item = await this.repo.findItemById(itemId);
    if (!item) throw createServiceError("Inventory item not found", 404);
    return this.batchRepo.listBatchesForItem(itemId);
  }

  // ---------------------------------------------------------------------------
  // Internal helpers
  // ---------------------------------------------------------------------------

  private async resolveApAccountId(
    glRepo: GeneralLedgerRepo,
    explicitId: string | undefined,
  ) {
    if (explicitId) {
      const account = await glRepo.findAccountById(explicitId);
      if (!account) {
        throw createServiceError("Payable account not found", 400);
      }
      return account.id;
    }
    const ap = await glRepo.findAccountByCode("2110");
    if (!ap) {
      throw createServiceError(
        'Default Accounts Payable (2110) is missing — run "Load default chart" first',
        400,
      );
    }
    return ap.id;
  }

  private async assertAccount(
    accountId: string,
    expected: AccountType,
    label: string,
  ) {
    const account = await this.glRepo.findAccountById(accountId);
    if (!account) {
      throw createServiceError(`${label} account not found`, 400);
    }
    if (account.type !== expected) {
      throw createServiceError(
        `${label} account "${account.name}" must be of type ${expected} (got ${account.type})`,
        400,
      );
    }
    return account;
  }
}

export const inventoryService = new InventoryService();
