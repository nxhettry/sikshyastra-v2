import { getCurrentSchoolId } from "../../lib/tenant-context";
import type {
  ListVendorsQuery,
  VendorInput,
  VendorUpdateInput,
} from "./vendor.dto";
import { VendorRepo, vendorRepo } from "./vendor.repo";
import { createServiceError } from "./service-error";
import { deriveVendorBalance, type VendorAllocationLike } from "./ap-ledger-balance";

export class VendorService {
  constructor(private readonly repo: VendorRepo = vendorRepo) {}

  async createVendor(input: VendorInput) {
    const existing = await this.repo.findVendorByName(input.name);
    if (existing) {
      throw createServiceError("A vendor with this name already exists", 400);
    }
    return this.repo.createVendor({
      schoolId: getCurrentSchoolId(),
      name: input.name,
      nameNp: input.nameNp,
      panVatNumber: input.panVatNumber,
      contactPerson: input.contactPerson,
      phone: input.phone,
      email: input.email || undefined,
      address: input.address,
      isActive: input.isActive ?? true,
    });
  }

  async updateVendor(id: string, input: VendorUpdateInput) {
    const existing = await this.repo.findVendorById(id);
    if (!existing) {
      throw createServiceError("Vendor not found", 404);
    }
    if (input.name && input.name !== existing.name) {
      const conflict = await this.repo.findVendorByName(input.name, id);
      if (conflict) {
        throw createServiceError("A vendor with this name already exists", 400);
      }
    }
    return this.repo.updateVendor(id, {
      ...input,
      email: input.email === "" ? null : input.email,
    });
  }

  async deleteVendor(id: string) {
    const existing = await this.repo.findVendorById(id);
    if (!existing) {
      throw createServiceError("Vendor not found", 404);
    }
    const billCount = await this.repo.countPurchaseBillsForVendor(id);
    if (billCount > 0) {
      throw createServiceError(
        "Vendor has purchase bills — deactivate instead of deleting",
        400,
      );
    }
    const expenseEntryCount = await this.repo.countExpenseEntriesForVendor(id);
    if (expenseEntryCount > 0) {
      throw createServiceError(
        "Vendor has expense entries — deactivate instead of deleting",
        400,
      );
    }
    await this.repo.deleteVendor(id);
    return { message: "Vendor deleted" };
  }

  async getVendor(id: string) {
    const vendor = await this.repo.findVendorById(id);
    if (!vendor) {
      throw createServiceError("Vendor not found", 404);
    }
    return vendor;
  }

  listVendors(query: ListVendorsQuery) {
    return this.repo.listVendors({
      activeOnly: query.activeOnly === "true",
      search: query.search,
    });
  }

  async getVendorBalance(id: string) {
    await this.getVendor(id);
    const [bills, allocationRows] = await Promise.all([
      this.repo.findCreditBillsForVendor(id),
      this.repo.findAllocationsForVendor(id),
    ]);

    const allocations: VendorAllocationLike[] = allocationRows.map((row) => ({
      billType: row.billType,
      billId: row.purchaseBillId ?? row.expenseEntryId ?? null,
      amount: row.amount,
    }));

    return deriveVendorBalance({ bills, allocations });
  }

  // Shared by recordVendorBill/payVendor/receiveInventory/createPurchaseBill so
  // every posting path resolves the same active-vendor check and a consistent
  // partyLabel, instead of trusting a client-supplied label.
  async requireActiveVendor(vendorId: string) {
    const vendor = await this.repo.findVendorById(vendorId);
    if (!vendor) {
      throw createServiceError("Vendor not found", 400);
    }
    if (!vendor.isActive) {
      throw createServiceError(`Vendor "${vendor.name}" is inactive`, 400);
    }
    return vendor;
  }
}

export const vendorService = new VendorService();
