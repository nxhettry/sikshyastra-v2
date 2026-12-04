import { InventoryMovementType } from "@prisma/client";
import { z } from "zod";

const moneyAmount = z.number().nonnegative();
const positiveAmount = z.number().positive();

export const inventoryItemSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  nameNp: z.string().optional(),
  description: z.string().optional(),
  unitOfMeasure: z.string().optional(),
  stockAccountId: z.string().uuid(),
  cogsAccountId: z.string().uuid(),
  salesAccountId: z.string().uuid(),
  reorderLevel: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
  // Opening stock is settable only on create; we treat openingQty * openingCost
  // as an opening balance (no JV — assumed already reflected in inventory
  // account opening balance). For later adjustments use adjustInventory.
  openingQuantity: moneyAmount.optional(),
  openingAverageCost: moneyAmount.optional(),
});

export const inventoryItemUpdateSchema = inventoryItemSchema
  .partial()
  .omit({ openingQuantity: true, openingAverageCost: true });

export const listInventoryItemsQuerySchema = z.object({
  activeOnly: z.enum(["true", "false"]).optional(),
});

export const receiveInventorySchema = z.object({
  itemId: z.string().uuid(),
  quantity: positiveAmount,
  unitCost: moneyAmount,
  // Payment side. CREDIT defaults to AP (2110), tagged with vendor party.
  // CASH credits the supplied cash/bank account.
  paymentMode: z.enum(["CASH", "CREDIT"]),
  cashOrBankAccountId: z.string().uuid().optional(),
  // Real Vendor master FK. Required when paymentMode is CREDIT (resolved
  // server-side for the AP party tag); optional but still accepted on CASH
  // receipts purely as batch traceability metadata.
  vendorId: z.string().uuid().optional(),
  payableAccountId: z.string().uuid().optional(),
  // FIFO batch metadata for the layer this receipt creates.
  batchNumber: z.string().optional(),
  expiryDate: z.string().optional(),
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const adjustInventorySchema = z.object({
  itemId: z.string().uuid(),
  // Signed quantity: negative for shrinkage / write-off, positive for found
  // stock. The cost side debit/credit follows the sign.
  quantityDelta: z.number().refine((v) => v !== 0, "Quantity delta cannot be zero"),
  // Contra account for the adjustment. For shrinkage this would normally be an
  // expense head; for found stock, an "Other Income" head.
  offsetAccountId: z.string().uuid(),
  // Found-stock (positive delta) only: cost to seed the new FIFO batch at.
  // Defaults to the item's current derived average cost when omitted.
  unitCost: z.number().nonnegative().optional(),
  batchNumber: z.string().optional(),
  date: z.string().optional(),
  memo: z.string().optional(),
  reference: z.string().optional(),
});

export const listMovementsQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
});

export type InventoryItemInput = z.infer<typeof inventoryItemSchema>;
export type InventoryItemUpdateInput = z.infer<typeof inventoryItemUpdateSchema>;
export type ListInventoryItemsQuery = z.infer<typeof listInventoryItemsQuerySchema>;
export type ReceiveInventoryInput = z.infer<typeof receiveInventorySchema>;
export type AdjustInventoryInput = z.infer<typeof adjustInventorySchema>;
export type ListMovementsQuery = z.infer<typeof listMovementsQuerySchema>;
export type InventoryMovementTypeT = InventoryMovementType;
