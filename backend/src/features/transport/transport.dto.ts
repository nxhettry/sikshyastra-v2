import { z } from "zod";

const uuidField = z.string().trim().min(1, "Invalid identifier");

export const transportStaffRoles = ["driver", "conductor", "helper"] as const;
export const transportVehicleTypes = ["bus", "mini_bus", "van", "jeep", "car", "other"] as const;
export const subscriptionStatuses = ["active", "paused", "cancelled"] as const;

export const tokenPayloadSchema = z.object({
  userId: z.string().trim().min(1),
  role: z.string().trim().min(1),
  permissions: z.array(z.string()).optional(),
});

// ── Location ────────────────────────────────────────────────────────────────
export const locationInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  nameNp: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  description: z.string().trim().max(300).optional(),
  isActive: z.boolean().optional(),
});

export const locationUpdateSchema = locationInputSchema.partial();

export const locationFiltersSchema = z.object({
  search: z.string().trim().optional(),
  isActive: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((v) => (typeof v === "boolean" ? v : v === undefined ? undefined : v === "true")),
});

// ── Route ───────────────────────────────────────────────────────────────────
export const routeStopInputSchema = z.object({
  locationId: uuidField,
  sequence: z.coerce.number().int().min(1),
  pickupTime: z.string().trim().max(10).optional(),
  dropTime: z.string().trim().max(10).optional(),
  notes: z.string().trim().max(200).optional(),
});

export const routeInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  code: z.string().trim().min(1).max(40).optional(),
  startLocationId: uuidField,
  endLocationId: uuidField,
  description: z.string().trim().max(400).optional(),
  distanceKm: z.coerce.number().min(0).optional(),
  estimatedMinutes: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  stops: z.array(routeStopInputSchema).optional(),
});

export const routeUpdateSchema = routeInputSchema.partial();

export const routeFiltersSchema = z.object({
  search: z.string().trim().optional(),
  isActive: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((v) => (typeof v === "boolean" ? v : v === undefined ? undefined : v === "true")),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

// ── Stops + Fares on existing routes ────────────────────────────────────────
export const addStopSchema = z.object({
  locationId: uuidField,
  sequence: z.coerce.number().int().min(1).optional(),
  pickupTime: z.string().trim().max(10).optional(),
  dropTime: z.string().trim().max(10).optional(),
  notes: z.string().trim().max(200).optional(),
});

export const updateStopSchema = z.object({
  sequence: z.coerce.number().int().min(1).optional(),
  pickupTime: z.string().trim().max(10).optional().nullable(),
  dropTime: z.string().trim().max(10).optional().nullable(),
  notes: z.string().trim().max(200).optional().nullable(),
});

export const reorderStopsSchema = z.object({
  order: z.array(uuidField).min(1),
});

export const farePeriods = ["monthly", "yearly"] as const;

export const fareInputSchema = z.object({
  fromStopId: uuidField,
  toStopId: uuidField,
  // Amount per period (monthly or yearly — see `period` below). The DB column is
  // historically called `monthlyFare`; semantically it's "fare amount per period".
  monthlyFare: z.coerce.number().min(0),
  period: z.enum(farePeriods).default("monthly"),
  oneWayFare: z.coerce.number().min(0).optional(),
  twoWayFare: z.coerce.number().min(0).optional(),
  notes: z.string().trim().max(200).optional(),
});

export const fareUpdateSchema = fareInputSchema.partial();

export const bulkFareInputSchema = z.object({
  fares: z.array(fareInputSchema).min(1),
});

// ── Vehicles ────────────────────────────────────────────────────────────────
export const vehicleInputSchema = z.object({
  registrationNo: z.string().trim().min(1).max(40),
  nickname: z.string().trim().max(80).optional(),
  vehicleType: z.enum(transportVehicleTypes).default("bus"),
  seatCapacity: z.coerce.number().int().min(1),
  manufacturer: z.string().trim().max(80).optional(),
  modelName: z.string().trim().max(80).optional(),
  modelYear: z.coerce.number().int().min(1900).optional(),
  color: z.string().trim().max(40).optional(),
  bluebookNumber: z.string().trim().max(80).optional(),
  insuranceProvider: z.string().trim().max(120).optional(),
  insuranceExpiry: z.coerce.date().optional(),
  permitExpiry: z.coerce.date().optional(),
  pollutionExpiry: z.coerce.date().optional(),
  notes: z.string().trim().max(400).optional(),
  isActive: z.boolean().optional(),
  routeId: uuidField.optional().nullable(),
});

export const vehicleUpdateSchema = vehicleInputSchema.partial();

export const vehicleFiltersSchema = z.object({
  search: z.string().trim().optional(),
  routeId: uuidField.optional(),
  isActive: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((v) => (typeof v === "boolean" ? v : v === undefined ? undefined : v === "true")),
});

// ── Staff ───────────────────────────────────────────────────────────────────
export const staffInputSchema = z.object({
  userId: uuidField.optional(),
  // Either link an existing user or create a new one inline.
  newUser: z
    .object({
      fullname: z.string().trim().min(1).max(120),
      phone: z.string().trim().min(7).max(30),
      email: z.string().trim().email().max(120).optional(),
      address: z.string().trim().max(300).optional(),
      password: z.string().trim().min(4).max(60).optional(),
    })
    .optional(),
  fullname: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  role: z.enum(transportStaffRoles),
  licenseNumber: z.string().trim().max(60).optional(),
  licenseExpiry: z.coerce.date().optional(),
  joinedOn: z.coerce.date().optional(),
  address: z.string().trim().max(300).optional(),
  emergencyContact: z.string().trim().max(60).optional(),
  notes: z.string().trim().max(400).optional(),
  isActive: z.boolean().optional(),
});

export const staffUpdateSchema = z.object({
  fullname: z.string().trim().min(1).max(120).optional(),
  phone: z.string().trim().min(7).max(30).optional(),
  role: z.enum(transportStaffRoles).optional(),
  licenseNumber: z.string().trim().max(60).optional().nullable(),
  licenseExpiry: z.coerce.date().optional().nullable(),
  joinedOn: z.coerce.date().optional().nullable(),
  address: z.string().trim().max(300).optional().nullable(),
  emergencyContact: z.string().trim().max(60).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const staffFiltersSchema = z.object({
  search: z.string().trim().optional(),
  role: z.enum(transportStaffRoles).optional(),
  isActive: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((v) => (typeof v === "boolean" ? v : v === undefined ? undefined : v === "true")),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
  page: z.coerce.number().int().min(1).optional(),
});

export const assignStaffSchema = z.object({
  staffId: uuidField,
  vehicleId: uuidField,
  role: z.enum(transportStaffRoles),
  assignedFrom: z.coerce.date().optional(),
  notes: z.string().trim().max(400).optional(),
});

// ── Subscription ────────────────────────────────────────────────────────────
export const subscriptionInputSchema = z.object({
  studentUserId: uuidField,
  routeId: uuidField,
  pickupStopId: uuidField,
  dropStopId: uuidField,
  // Optional fare-amount override; defaults to the fare matrix value for the pair.
  monthlyFare: z.coerce.number().min(0).optional(),
  // Optional period override; defaults to the matched fare row's period.
  period: z.enum(farePeriods).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  notes: z.string().trim().max(400).optional(),
});

export const subscriptionUpdateSchema = z.object({
  pickupStopId: uuidField.optional(),
  dropStopId: uuidField.optional(),
  monthlyFare: z.coerce.number().min(0).optional(),
  period: z.enum(farePeriods).optional(),
  status: z.enum(subscriptionStatuses).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
});

export const subscriptionFiltersSchema = z.object({
  routeId: uuidField.optional(),
  studentUserId: uuidField.optional(),
  status: z.enum(subscriptionStatuses).optional(),
  search: z.string().trim().optional(),
});

export const billSubscriptionsSchema = z.object({
  routeId: uuidField.optional(),
  studentUserIds: z.array(uuidField).optional(),
  monthLabel: z.string().trim().max(60).optional(),
  chargeDate: z.coerce.date().optional(),
  notes: z.string().trim().max(400).optional(),
}).superRefine((v, ctx) => {
  if (!v.routeId && (!v.studentUserIds || v.studentUserIds.length === 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["routeId"],
      message: "Provide routeId or studentUserIds to scope the billing",
    });
  }
});

export const idParamSchema = z.object({ id: uuidField });
export const routeIdParamSchema = z.object({ routeId: uuidField });
export const routeStopIdParamSchema = z.object({
  routeId: uuidField,
  stopId: uuidField,
});

export type LocationInput = z.infer<typeof locationInputSchema>;
export type LocationUpdate = z.infer<typeof locationUpdateSchema>;
export type LocationFilters = z.infer<typeof locationFiltersSchema>;
export type RouteInput = z.infer<typeof routeInputSchema>;
export type RouteUpdate = z.infer<typeof routeUpdateSchema>;
export type RouteFilters = z.infer<typeof routeFiltersSchema>;
export type AddStopInput = z.infer<typeof addStopSchema>;
export type UpdateStopInput = z.infer<typeof updateStopSchema>;
export type ReorderStopsInput = z.infer<typeof reorderStopsSchema>;
export type FareInput = z.infer<typeof fareInputSchema>;
export type FareUpdate = z.infer<typeof fareUpdateSchema>;
export type BulkFareInput = z.infer<typeof bulkFareInputSchema>;
export type VehicleInput = z.infer<typeof vehicleInputSchema>;
export type VehicleUpdate = z.infer<typeof vehicleUpdateSchema>;
export type VehicleFilters = z.infer<typeof vehicleFiltersSchema>;
export type StaffInput = z.infer<typeof staffInputSchema>;
export type StaffUpdate = z.infer<typeof staffUpdateSchema>;
export type StaffFilters = z.infer<typeof staffFiltersSchema>;
export type AssignStaffInput = z.infer<typeof assignStaffSchema>;
export type SubscriptionInput = z.infer<typeof subscriptionInputSchema>;
export type SubscriptionUpdate = z.infer<typeof subscriptionUpdateSchema>;
export type SubscriptionFilters = z.infer<typeof subscriptionFiltersSchema>;
export type BillSubscriptionsInput = z.infer<typeof billSubscriptionsSchema>;
