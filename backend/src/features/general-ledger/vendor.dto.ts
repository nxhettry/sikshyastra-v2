import { z } from "zod";

export const vendorSchema = z.object({
  name: z.string().min(1),
  nameNp: z.string().optional(),
  panVatNumber: z.string().optional(),
  contactPerson: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const vendorUpdateSchema = vendorSchema.partial();

export const listVendorsQuerySchema = z.object({
  activeOnly: z.enum(["true", "false"]).optional(),
  search: z.string().optional(),
});

export type VendorInput = z.infer<typeof vendorSchema>;
export type VendorUpdateInput = z.infer<typeof vendorUpdateSchema>;
export type ListVendorsQuery = z.infer<typeof listVendorsQuerySchema>;
