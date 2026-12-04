import { attachStudentClassNames } from "../../lib/student-class-names";
import { compareStudentOrder, profileStudentOrder } from "../../lib/student-order";
import {
  AddStopInput,
  AssignStaffInput,
  BillSubscriptionsInput,
  BulkFareInput,
  FareInput,
  FareUpdate,
  LocationFilters,
  LocationInput,
  LocationUpdate,
  ReorderStopsInput,
  RouteFilters,
  RouteInput,
  RouteUpdate,
  StaffFilters,
  StaffInput,
  StaffUpdate,
  SubscriptionFilters,
  SubscriptionInput,
  SubscriptionUpdate,
  UpdateStopInput,
  VehicleFilters,
  VehicleInput,
  VehicleUpdate,
} from "./transport.dto";
import {
  transportLocationRepo,
  transportPrisma,
  transportRouteFareRepo,
  transportRouteRepo,
  transportRouteStopRepo,
  transportStaffAssignmentRepo,
  transportStaffRepo,
  transportSubscriptionRepo,
  transportVehicleRepo,
  userRepo,
} from "./transport.repo";
import { getCurrentSchoolId } from "../../lib/tenant-context";
import { nextVoucherNumber } from "../../lib/voucher-sequence";
import { resolveCurrentFiscalYearId } from "../../lib/current-fiscal-year";

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

type GenericMap = Record<string, unknown>;

export const createServiceError = (
  message: string,
  statusCode: number,
  details?: unknown
): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

const normalizeText = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 20);

// GL codes for transport postings — match the seeded chart of accounts.
const GL_CODE_STUDENT_RECEIVABLE = "1131";
const GL_CODE_TRANSPORT_INCOME = "4140";

const ROLE_PERMISSIONS: Record<string, string[]> = {
  principal: ["*"],
  admin: [
    "transport:locations:manage",
    "transport:routes:manage",
    "transport:vehicles:manage",
    "transport:staff:manage",
    "transport:subscriptions:manage",
    "transport:billing:run",
    "transport:view",
  ],
  accountant: [
    "transport:subscriptions:manage",
    "transport:billing:run",
    "transport:view",
  ],
  viceprincipal: ["transport:view"],
  coordinator: ["transport:view"],
  teacher: ["transport:view"],
  student: [],
  parent: [],
  librarian: [],
};

class TransportService {
  getPermissionsForRole(role: string, tokenPermissions?: string[]) {
    if (tokenPermissions && tokenPermissions.length > 0) return tokenPermissions;
    return ROLE_PERMISSIONS[role] || [];
  }

  hasAnyPermission(role: string, permissions: string[], required: string[]) {
    if (role === "principal" || permissions.includes("*")) return true;
    return required.some((p) => permissions.includes(p));
  }

  // ── Locations ────────────────────────────────────────────────────────────
  async listLocations(filters: LocationFilters) {
    const where: GenericMap = {};
    if (filters.search) {
      const s = filters.search;
      where.OR = [
        { name: { contains: s, mode: "insensitive" } },
        { nameNp: { contains: s, mode: "insensitive" } },
        { district: { contains: s, mode: "insensitive" } },
      ];
    }
    if (typeof filters.isActive === "boolean") where.isActive = filters.isActive;

    const locations = await transportLocationRepo.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { name: "asc" }],
    });

    return { locations, total: locations.length };
  }

  async createLocation(data: LocationInput) {
    const name = data.name.trim();
    const existing = await transportLocationRepo.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) {
      throw createServiceError("Location with this name already exists", 409);
    }

    return transportLocationRepo.create({
      data: {
        name,
        nameNp: data.nameNp || null,
        district: data.district || null,
        description: data.description || null,
        isActive: data.isActive ?? true,
      },
    });
  }

  async updateLocation(id: string, data: LocationUpdate) {
    await this.getLocationOrThrow(id);
    return transportLocationRepo.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.nameNp !== undefined ? { nameNp: data.nameNp || null } : {}),
        ...(data.district !== undefined ? { district: data.district || null } : {}),
        ...(data.description !== undefined
          ? { description: data.description || null }
          : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
  }

  async deleteLocation(id: string) {
    await this.getLocationOrThrow(id);
    const usedAsStop = await transportRouteStopRepo.count({
      where: { locationId: id },
    });
    const usedAsTerminus = await transportRouteRepo.count({
      where: { OR: [{ startLocationId: id }, { endLocationId: id }] },
    });
    if (usedAsStop > 0 || usedAsTerminus > 0) {
      throw createServiceError(
        "Cannot delete: location is referenced by one or more routes",
        400
      );
    }
    await transportLocationRepo.delete({ where: { id } });
    return null;
  }

  private async getLocationOrThrow(id: string) {
    const loc = await transportLocationRepo.findUnique({ where: { id } });
    if (!loc) throw createServiceError("Location not found", 404);
    return loc;
  }

  // ── Routes ───────────────────────────────────────────────────────────────
  async listRoutes(filters: RouteFilters) {
    const where: GenericMap = {};
    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: "insensitive" } },
        { code: { contains: filters.search, mode: "insensitive" } },
      ];
    }
    if (typeof filters.isActive === "boolean") where.isActive = filters.isActive;

    const limit = filters.limit;
    const offset =
      filters.offset ?? (filters.page && limit ? (filters.page - 1) * limit : 0);

    // Run list + count in parallel so pagination metadata is one round-trip.
    const [routes, total] = await Promise.all([
      transportRouteRepo.findMany({
        where,
        include: {
          startLocation: true,
          endLocation: true,
          _count: { select: { stops: true, subscriptions: true, vehicles: true } },
        },
        orderBy: [{ isActive: "desc" }, { name: "asc" }],
        ...(limit ? { take: limit, skip: offset } : {}),
      }),
      transportRouteRepo.count({ where }),
    ]);

    return {
      routes,
      total,
      pagination: {
        limit: limit ?? total,
        offset,
        page: limit && limit > 0 ? Math.floor(offset / limit) + 1 : 1,
        total,
        totalPages: limit && limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1,
      },
    };
  }

  async getRouteDetail(routeId: string) {
    const route = await transportRouteRepo.findUnique({
      where: { id: routeId },
      include: {
        startLocation: true,
        endLocation: true,
        stops: {
          include: { location: true },
          orderBy: { sequence: "asc" },
        },
        fares: true,
        vehicles: {
          include: {
            staffAssignments: {
              where: { isActive: true },
              include: { staff: true },
            },
          },
        },
      },
    });

    if (!route) throw createServiceError("Route not found", 404);

    return route;
  }

  async createRoute(data: RouteInput) {
    if (data.startLocationId === data.endLocationId) {
      throw createServiceError(
        "Start and end locations must be different",
        400
      );
    }

    await this.getLocationOrThrow(data.startLocationId);
    await this.getLocationOrThrow(data.endLocationId);

    if (data.code) {
      const dup = await transportRouteRepo.findFirst({
        where: { code: data.code.trim() },
        select: { id: true },
      });
      if (dup) {
        throw createServiceError("Route code already exists", 409);
      }
    }

    return transportPrisma.$transaction(async (tx: any) => {
      const route = await tx.transportRoute.create({
        data: {
          name: data.name.trim(),
          code: data.code?.trim() || null,
          startLocationId: data.startLocationId,
          endLocationId: data.endLocationId,
          description: data.description || null,
          distanceKm: data.distanceKm ?? null,
          estimatedMinutes: data.estimatedMinutes ?? null,
          isActive: data.isActive ?? true,
        },
      });

      // Always seed first + last stops as the terminus locations so the fare
      // matrix can include the endpoints from day one. Caller-provided stops
      // are inserted in between with their declared sequence values.
      const seededStops: Array<{
        locationId: string;
        sequence: number;
        pickupTime?: string;
        dropTime?: string;
      }> = [
        { locationId: data.startLocationId, sequence: 1 },
      ];

      const middleStops = (data.stops || []).filter(
        (s) =>
          s.locationId !== data.startLocationId &&
          s.locationId !== data.endLocationId
      );
      // Renumber sequences after the start (2..N) so callers can omit gaps.
      middleStops
        .sort((a, b) => a.sequence - b.sequence)
        .forEach((s, idx) => {
          seededStops.push({
            locationId: s.locationId,
            sequence: idx + 2,
            pickupTime: s.pickupTime,
            dropTime: s.dropTime,
          });
        });
      seededStops.push({
        locationId: data.endLocationId,
        sequence: seededStops.length + 1,
      });

      for (const stop of seededStops) {
        await tx.transportRouteStop.create({
          data: {
            routeId: route.id,
            locationId: stop.locationId,
            sequence: stop.sequence,
            pickupTime: stop.pickupTime ?? null,
            dropTime: stop.dropTime ?? null,
          },
        });
      }

      return route;
    });
  }

  async updateRoute(routeId: string, data: RouteUpdate) {
    const route = await this.getRouteOrThrow(routeId);

    if (data.code && data.code !== route.code) {
      const dup = await transportRouteRepo.findFirst({
        where: { code: data.code, id: { not: routeId } },
        select: { id: true },
      });
      if (dup) {
        throw createServiceError("Route code already exists", 409);
      }
    }

    if (
      data.startLocationId &&
      data.endLocationId &&
      data.startLocationId === data.endLocationId
    ) {
      throw createServiceError("Start and end locations must differ", 400);
    }

    return transportRouteRepo.update({
      where: { id: routeId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.code !== undefined ? { code: data.code || null } : {}),
        ...(data.startLocationId !== undefined
          ? { startLocationId: data.startLocationId }
          : {}),
        ...(data.endLocationId !== undefined
          ? { endLocationId: data.endLocationId }
          : {}),
        ...(data.description !== undefined
          ? { description: data.description || null }
          : {}),
        ...(data.distanceKm !== undefined ? { distanceKm: data.distanceKm } : {}),
        ...(data.estimatedMinutes !== undefined
          ? { estimatedMinutes: data.estimatedMinutes }
          : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
  }

  async deleteRoute(routeId: string) {
    await this.getRouteOrThrow(routeId);
    const activeSubs = await transportSubscriptionRepo.count({
      where: { routeId, status: "active" },
    });
    if (activeSubs > 0) {
      throw createServiceError(
        `Cannot delete: ${activeSubs} active student subscriptions exist on this route. Cancel them first.`,
        400
      );
    }
    await transportRouteRepo.delete({ where: { id: routeId } });
    return null;
  }

  private async getRouteOrThrow(routeId: string) {
    const route = await transportRouteRepo.findUnique({
      where: { id: routeId },
    });
    if (!route) throw createServiceError("Route not found", 404);
    return route;
  }

  // ── Route stops ──────────────────────────────────────────────────────────
  async addStop(routeId: string, data: AddStopInput) {
    await this.getRouteOrThrow(routeId);
    await this.getLocationOrThrow(data.locationId);

    const dup = await transportRouteStopRepo.findFirst({
      where: { routeId, locationId: data.locationId },
      select: { id: true },
    });
    if (dup) {
      throw createServiceError(
        "This location is already a stop on this route",
        409
      );
    }

    return transportPrisma.$transaction(async (tx: any) => {
      const existingStops = await tx.transportRouteStop.findMany({
        where: { routeId },
        orderBy: { sequence: "asc" },
      });

      let sequence = data.sequence ?? existingStops.length + 1;
      if (sequence < 1) sequence = 1;
      if (sequence > existingStops.length + 1)
        sequence = existingStops.length + 1;

      // Shift sequences for stops at or after the insertion point. We bump
      // upward in descending order to avoid colliding with the unique
      // (routeId, sequence) constraint during the update.
      const toShift = existingStops
        .filter((s: any) => s.sequence >= sequence)
        .sort((a: any, b: any) => b.sequence - a.sequence);

      for (const s of toShift) {
        await tx.transportRouteStop.update({
          where: { id: s.id },
          data: { sequence: s.sequence + 1 },
        });
      }

      return tx.transportRouteStop.create({
        data: {
          routeId,
          locationId: data.locationId,
          sequence,
          pickupTime: data.pickupTime || null,
          dropTime: data.dropTime || null,
          notes: data.notes || null,
        },
        include: { location: true },
      });
    });
  }

  async updateStop(routeId: string, stopId: string, data: UpdateStopInput) {
    const stop = await transportRouteStopRepo.findUnique({
      where: { id: stopId },
    });
    if (!stop || stop.routeId !== routeId) {
      throw createServiceError("Stop not found on this route", 404);
    }

    return transportRouteStopRepo.update({
      where: { id: stopId },
      data: {
        ...(data.sequence !== undefined ? { sequence: data.sequence } : {}),
        ...(data.pickupTime !== undefined
          ? { pickupTime: data.pickupTime || null }
          : {}),
        ...(data.dropTime !== undefined ? { dropTime: data.dropTime || null } : {}),
        ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
      },
      include: { location: true },
    });
  }

  async reorderStops(routeId: string, data: ReorderStopsInput) {
    await this.getRouteOrThrow(routeId);

    const stops = await transportRouteStopRepo.findMany({
      where: { routeId },
      select: { id: true },
    });
    const existingIds = new Set<string>(stops.map((s: any) => s.id));

    if (data.order.length !== stops.length) {
      throw createServiceError(
        "Order array must contain every stop id exactly once",
        400
      );
    }
    for (const id of data.order) {
      if (!existingIds.has(id)) {
        throw createServiceError(`Unknown stop id in order: ${id}`, 400);
      }
    }

    return transportPrisma.$transaction(async (tx: any) => {
      // Phase 1: bump everyone above the max value to avoid unique collisions.
      const offset = stops.length + 100;
      for (let i = 0; i < data.order.length; i += 1) {
        await tx.transportRouteStop.update({
          where: { id: data.order[i] },
          data: { sequence: i + 1 + offset },
        });
      }
      // Phase 2: write the final sequence.
      for (let i = 0; i < data.order.length; i += 1) {
        await tx.transportRouteStop.update({
          where: { id: data.order[i] },
          data: { sequence: i + 1 },
        });
      }
      return tx.transportRouteStop.findMany({
        where: { routeId },
        include: { location: true },
        orderBy: { sequence: "asc" },
      });
    });
  }

  async deleteStop(routeId: string, stopId: string) {
    const stop = await transportRouteStopRepo.findUnique({
      where: { id: stopId },
    });
    if (!stop || stop.routeId !== routeId) {
      throw createServiceError("Stop not found on this route", 404);
    }

    const subsUsingStop = await transportSubscriptionRepo.count({
      where: {
        OR: [{ pickupStopId: stopId }, { dropStopId: stopId }],
        status: { in: ["active", "paused"] },
      },
    });
    if (subsUsingStop > 0) {
      throw createServiceError(
        "Cannot delete: there are active subscriptions using this stop",
        400
      );
    }

    return transportPrisma.$transaction(async (tx: any) => {
      await tx.transportRouteStop.delete({ where: { id: stopId } });
      // Resequence remaining stops 1..N to keep ordering tidy.
      const remaining = await tx.transportRouteStop.findMany({
        where: { routeId },
        orderBy: { sequence: "asc" },
      });
      const offset = remaining.length + 100;
      for (let i = 0; i < remaining.length; i += 1) {
        await tx.transportRouteStop.update({
          where: { id: remaining[i].id },
          data: { sequence: i + 1 + offset },
        });
      }
      for (let i = 0; i < remaining.length; i += 1) {
        await tx.transportRouteStop.update({
          where: { id: remaining[i].id },
          data: { sequence: i + 1 },
        });
      }
      return null;
    });
  }

  // ── Fares ────────────────────────────────────────────────────────────────
  private async validateFarePair(
    routeId: string,
    fromStopId: string,
    toStopId: string
  ) {
    if (fromStopId === toStopId) {
      throw createServiceError("From and to stops must differ", 400);
    }
    const stops = await transportRouteStopRepo.findMany({
      where: { id: { in: [fromStopId, toStopId] }, routeId },
      select: { id: true, sequence: true },
    });
    if (stops.length !== 2) {
      throw createServiceError("Both stops must belong to this route", 400);
    }
    const fromSeq = stops.find((s: any) => s.id === fromStopId)?.sequence;
    const toSeq = stops.find((s: any) => s.id === toStopId)?.sequence;
    if (fromSeq === undefined || toSeq === undefined || fromSeq >= toSeq) {
      throw createServiceError(
        "From stop must come before the to stop in route order",
        400
      );
    }
  }

  async upsertFare(routeId: string, data: FareInput) {
    await this.getRouteOrThrow(routeId);
    await this.validateFarePair(routeId, data.fromStopId, data.toStopId);

    return transportRouteFareRepo.upsert({
      where: {
        routeId_fromStopId_toStopId: {
          routeId,
          fromStopId: data.fromStopId,
          toStopId: data.toStopId,
        },
      },
      update: {
        monthlyFare: round2(data.monthlyFare),
        period: data.period,
        oneWayFare: data.oneWayFare !== undefined ? round2(data.oneWayFare) : null,
        twoWayFare: data.twoWayFare !== undefined ? round2(data.twoWayFare) : null,
        notes: data.notes ?? null,
      },
      create: {
        routeId,
        fromStopId: data.fromStopId,
        toStopId: data.toStopId,
        monthlyFare: round2(data.monthlyFare),
        period: data.period,
        oneWayFare: data.oneWayFare !== undefined ? round2(data.oneWayFare) : null,
        twoWayFare: data.twoWayFare !== undefined ? round2(data.twoWayFare) : null,
        notes: data.notes || null,
      },
    });
  }

  async upsertFaresBulk(routeId: string, data: BulkFareInput) {
    await this.getRouteOrThrow(routeId);
    return transportPrisma.$transaction(async (tx: any) => {
      const out = [];
      for (const f of data.fares) {
        await this.validateFarePair(routeId, f.fromStopId, f.toStopId);
        const upserted = await tx.transportRouteFare.upsert({
          where: {
            routeId_fromStopId_toStopId: {
              routeId,
              fromStopId: f.fromStopId,
              toStopId: f.toStopId,
            },
          },
          update: {
            monthlyFare: round2(f.monthlyFare),
            period: f.period,
            oneWayFare: f.oneWayFare !== undefined ? round2(f.oneWayFare) : null,
            twoWayFare: f.twoWayFare !== undefined ? round2(f.twoWayFare) : null,
            notes: f.notes ?? null,
          },
          create: {
            routeId,
            fromStopId: f.fromStopId,
            toStopId: f.toStopId,
            monthlyFare: round2(f.monthlyFare),
            period: f.period,
            oneWayFare: f.oneWayFare !== undefined ? round2(f.oneWayFare) : null,
            twoWayFare: f.twoWayFare !== undefined ? round2(f.twoWayFare) : null,
            notes: f.notes || null,
          },
        });
        out.push(upserted);
      }
      return out;
    });
  }

  async deleteFare(routeId: string, fareId: string) {
    const fare = await transportRouteFareRepo.findUnique({ where: { id: fareId } });
    if (!fare || fare.routeId !== routeId) {
      throw createServiceError("Fare not found on this route", 404);
    }
    await transportRouteFareRepo.delete({ where: { id: fareId } });
    return null;
  }

  // ── Vehicles ─────────────────────────────────────────────────────────────
  async listVehicles(filters: VehicleFilters) {
    const where: GenericMap = {};
    if (filters.search) {
      const s = filters.search;
      where.OR = [
        { registrationNo: { contains: s, mode: "insensitive" } },
        { nickname: { contains: s, mode: "insensitive" } },
        { modelName: { contains: s, mode: "insensitive" } },
      ];
    }
    if (filters.routeId) where.routeId = filters.routeId;
    if (typeof filters.isActive === "boolean") where.isActive = filters.isActive;

    const vehicles = await transportVehicleRepo.findMany({
      where,
      include: {
        route: { select: { id: true, name: true, code: true } },
        staffAssignments: {
          where: { isActive: true },
          include: { staff: true },
        },
      },
      orderBy: [{ isActive: "desc" }, { registrationNo: "asc" }],
    });
    return { vehicles, total: vehicles.length };
  }

  async createVehicle(data: VehicleInput) {
    const dup = await transportVehicleRepo.findFirst({
      where: { registrationNo: data.registrationNo.trim() },
      select: { id: true },
    });
    if (dup) {
      throw createServiceError("Vehicle with this registration number already exists", 409);
    }
    if (data.routeId) await this.getRouteOrThrow(data.routeId);

    return transportVehicleRepo.create({
      data: {
        registrationNo: data.registrationNo.trim(),
        nickname: data.nickname || null,
        vehicleType: data.vehicleType,
        seatCapacity: data.seatCapacity,
        manufacturer: data.manufacturer || null,
        modelName: data.modelName || null,
        modelYear: data.modelYear ?? null,
        color: data.color || null,
        bluebookNumber: data.bluebookNumber || null,
        insuranceProvider: data.insuranceProvider || null,
        insuranceExpiry: data.insuranceExpiry ?? null,
        permitExpiry: data.permitExpiry ?? null,
        pollutionExpiry: data.pollutionExpiry ?? null,
        notes: data.notes || null,
        isActive: data.isActive ?? true,
        routeId: data.routeId || null,
      },
    });
  }

  async updateVehicle(id: string, data: VehicleUpdate) {
    const vehicle = await transportVehicleRepo.findUnique({ where: { id } });
    if (!vehicle) throw createServiceError("Vehicle not found", 404);

    if (data.routeId) await this.getRouteOrThrow(data.routeId);

    return transportVehicleRepo.update({
      where: { id },
      data: {
        ...(data.registrationNo !== undefined
          ? { registrationNo: data.registrationNo }
          : {}),
        ...(data.nickname !== undefined ? { nickname: data.nickname || null } : {}),
        ...(data.vehicleType !== undefined
          ? { vehicleType: data.vehicleType }
          : {}),
        ...(data.seatCapacity !== undefined
          ? { seatCapacity: data.seatCapacity }
          : {}),
        ...(data.manufacturer !== undefined
          ? { manufacturer: data.manufacturer || null }
          : {}),
        ...(data.modelName !== undefined
          ? { modelName: data.modelName || null }
          : {}),
        ...(data.modelYear !== undefined ? { modelYear: data.modelYear } : {}),
        ...(data.color !== undefined ? { color: data.color || null } : {}),
        ...(data.bluebookNumber !== undefined
          ? { bluebookNumber: data.bluebookNumber || null }
          : {}),
        ...(data.insuranceProvider !== undefined
          ? { insuranceProvider: data.insuranceProvider || null }
          : {}),
        ...(data.insuranceExpiry !== undefined
          ? { insuranceExpiry: data.insuranceExpiry }
          : {}),
        ...(data.permitExpiry !== undefined
          ? { permitExpiry: data.permitExpiry }
          : {}),
        ...(data.pollutionExpiry !== undefined
          ? { pollutionExpiry: data.pollutionExpiry }
          : {}),
        ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(data.routeId !== undefined ? { routeId: data.routeId || null } : {}),
      },
    });
  }

  async deleteVehicle(id: string) {
    const vehicle = await transportVehicleRepo.findUnique({ where: { id } });
    if (!vehicle) throw createServiceError("Vehicle not found", 404);
    await transportVehicleRepo.delete({ where: { id } });
    return null;
  }

  // ── Staff ────────────────────────────────────────────────────────────────
  private async generateUniqueUsername(fullname: string, tx: any) {
    const normalized = normalizeText(fullname) || "staff";
    let suffix = 0;
    while (suffix < 9999) {
      const candidate = suffix === 0 ? normalized : `${normalized}${suffix}`;
      const exists = await tx.user.findFirst({
        where: { username: candidate },
        select: { id: true },
      });
      if (!exists) return candidate;
      suffix += 1;
    }
    return `${normalized}${Date.now().toString().slice(-4)}`;
  }

  async listStaff(filters: StaffFilters) {
    const where: GenericMap = {};
    if (filters.search) {
      const s = filters.search;
      where.OR = [
        { fullname: { contains: s, mode: "insensitive" } },
        { phone: { contains: s, mode: "insensitive" } },
        { licenseNumber: { contains: s, mode: "insensitive" } },
      ];
    }
    if (filters.role) where.role = filters.role;
    if (typeof filters.isActive === "boolean") where.isActive = filters.isActive;

    const limit = filters.limit;
    const offset =
      filters.offset ?? (filters.page && limit ? (filters.page - 1) * limit : 0);

    const [staff, total] = await Promise.all([
      transportStaffRepo.findMany({
        where,
        include: {
          user: { select: { id: true, fullname: true, username: true, email: true } },
          assignments: {
            where: { isActive: true },
            include: {
              vehicle: { select: { id: true, registrationNo: true, nickname: true } },
            },
          },
        },
        orderBy: [{ isActive: "desc" }, { fullname: "asc" }],
        ...(limit ? { take: limit, skip: offset } : {}),
      }),
      transportStaffRepo.count({ where }),
    ]);

    return {
      staff,
      total,
      pagination: {
        limit: limit ?? total,
        offset,
        page: limit && limit > 0 ? Math.floor(offset / limit) + 1 : 1,
        total,
        totalPages: limit && limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1,
      },
    };
  }

  async createStaff(data: StaffInput, actorId: string) {
    return transportPrisma.$transaction(async (tx: any) => {
      let userId: string | null = null;
      let fullname = data.fullname?.trim() || "";
      let phone = data.phone?.trim() || "";
      let generatedPassword: string | undefined;
      let generatedUsername: string | undefined;

      if (data.userId) {
        const user = await tx.user.findUnique({
          where: { id: data.userId },
          select: { id: true, fullname: true, phone: true },
        });
        if (!user) throw createServiceError("Linked user not found", 404);
        userId = user.id;
        fullname = fullname || user.fullname;
        phone = phone || user.phone;
      } else if (data.newUser) {
        // Inline-create a User account so the staff member can log in if needed.
        const phoneDup = await tx.user.findFirst({
          where: { phone: data.newUser.phone },
          select: { id: true },
        });
        if (phoneDup) {
          throw createServiceError("A user with this phone already exists", 409);
        }
        if (data.newUser.email) {
          const emailDup = await tx.user.findFirst({
            where: { email: data.newUser.email.toLowerCase() },
            select: { id: true },
          });
          if (emailDup) {
            throw createServiceError("A user with this email already exists", 409);
          }
        }
        const username = await this.generateUniqueUsername(data.newUser.fullname, tx);
        generatedUsername = username;
        generatedPassword = data.newUser.password || `${username}@123`;
        const created = await tx.user.create({
          data: {
            fullname: data.newUser.fullname,
            username,
            password: generatedPassword,
            phone: data.newUser.phone,
            email: data.newUser.email?.toLowerCase() || null,
            address: data.newUser.address || null,
            role: data.role === "driver" ? "driver" : "staff",
            isActive: true,
          },
          select: { id: true, fullname: true, phone: true, username: true },
        });
        userId = created.id;
        fullname = fullname || created.fullname;
        phone = phone || created.phone;
      }

      if (!fullname) throw createServiceError("fullname is required", 400);
      if (!phone) throw createServiceError("phone is required", 400);

      if (userId) {
        const existingForUser = await tx.transportStaff.findUnique({
          where: { userId },
          select: { id: true },
        });
        if (existingForUser) {
          throw createServiceError(
            "This user is already registered as transport staff",
            409
          );
        }
      }

      const staff = await tx.transportStaff.create({
        data: {
          userId,
          fullname,
          phone,
          role: data.role,
          licenseNumber: data.licenseNumber || null,
          licenseExpiry: data.licenseExpiry ?? null,
          joinedOn: data.joinedOn ?? null,
          address: data.address || null,
          emergencyContact: data.emergencyContact || null,
          notes: data.notes || null,
          isActive: data.isActive ?? true,
        },
      });

      return {
        ...staff,
        generatedPassword,
        generatedUsername,
        actorId,
      };
    });
  }

  async updateStaff(id: string, data: StaffUpdate) {
    const staff = await transportStaffRepo.findUnique({ where: { id } });
    if (!staff) throw createServiceError("Staff not found", 404);

    return transportStaffRepo.update({
      where: { id },
      data: {
        ...(data.fullname !== undefined ? { fullname: data.fullname } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.licenseNumber !== undefined
          ? { licenseNumber: data.licenseNumber || null }
          : {}),
        ...(data.licenseExpiry !== undefined
          ? { licenseExpiry: data.licenseExpiry }
          : {}),
        ...(data.joinedOn !== undefined ? { joinedOn: data.joinedOn } : {}),
        ...(data.address !== undefined ? { address: data.address || null } : {}),
        ...(data.emergencyContact !== undefined
          ? { emergencyContact: data.emergencyContact || null }
          : {}),
        ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
  }

  async deleteStaff(id: string) {
    const staff = await transportStaffRepo.findUnique({ where: { id } });
    if (!staff) throw createServiceError("Staff not found", 404);
    await transportStaffRepo.delete({ where: { id } });
    return null;
  }

  async assignStaff(data: AssignStaffInput) {
    const staff = await transportStaffRepo.findUnique({
      where: { id: data.staffId },
    });
    if (!staff) throw createServiceError("Staff not found", 404);

    const vehicle = await transportVehicleRepo.findUnique({
      where: { id: data.vehicleId },
    });
    if (!vehicle) throw createServiceError("Vehicle not found", 404);

    // End the staff member's other active assignments — one bus at a time.
    return transportPrisma.$transaction(async (tx: any) => {
      await tx.transportStaffAssignment.updateMany({
        where: { staffId: data.staffId, isActive: true },
        data: { isActive: false, assignedTo: new Date() },
      });

      return tx.transportStaffAssignment.create({
        data: {
          staffId: data.staffId,
          vehicleId: data.vehicleId,
          role: data.role,
          assignedFrom: data.assignedFrom ?? new Date(),
          notes: data.notes || null,
          isActive: true,
        },
        include: {
          staff: true,
          vehicle: { select: { id: true, registrationNo: true, nickname: true } },
        },
      });
    });
  }

  async unassignStaff(assignmentId: string) {
    const assignment = await transportStaffAssignmentRepo.findUnique({
      where: { id: assignmentId },
    });
    if (!assignment) throw createServiceError("Assignment not found", 404);
    return transportStaffAssignmentRepo.update({
      where: { id: assignmentId },
      data: { isActive: false, assignedTo: new Date() },
    });
  }

  // ── Subscriptions ────────────────────────────────────────────────────────
  async listSubscriptions(filters: SubscriptionFilters) {
    const where: GenericMap = {};
    if (filters.routeId) where.routeId = filters.routeId;
    if (filters.studentUserId) where.studentUserId = filters.studentUserId;
    if (filters.status) where.status = filters.status;

    const subscriptions = await transportSubscriptionRepo.findMany({
      where,
      include: {
        student: { select: { id: true, fullname: true, username: true, phone: true, studentProfile: { select: { classId: true, sectionId: true, rollNumber: true } } } },
        route: { select: { id: true, name: true, code: true } },
        pickupStop: { include: { location: true } },
        dropStop: { include: { location: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    });

    let filtered = subscriptions;
    if (filters.search) {
      const s = filters.search.toLowerCase();
      filtered = subscriptions.filter((sub: any) => {
        const name = sub.student?.fullname?.toLowerCase() ?? "";
        const phone = sub.student?.phone?.toLowerCase() ?? "";
        const route = sub.route?.name?.toLowerCase() ?? "";
        return (
          name.includes(s) || phone.includes(s) || route.includes(s)
        );
      });
    }

    await attachStudentClassNames(filtered.map((s: any)=>s.student?.studentProfile));
    filtered.sort((a: any,b: any) => compareStudentOrder(profileStudentOrder(a.student),profileStudentOrder(b.student)));
    return { subscriptions: filtered, total: filtered.length };
  }

  private async resolveFareForStops(
    routeId: string,
    fromStopId: string,
    toStopId: string
  ): Promise<{ amount: number; period: "monthly" | "yearly" } | null> {
    const fare = await transportRouteFareRepo.findFirst({
      where: { routeId, fromStopId, toStopId },
    });
    if (fare)
      return {
        amount: fare.monthlyFare,
        period: (fare.period === "yearly" ? "yearly" : "monthly"),
      };
    // Try the reverse direction since fares are often symmetric in practice.
    const rev = await transportRouteFareRepo.findFirst({
      where: { routeId, fromStopId: toStopId, toStopId: fromStopId },
    });
    if (!rev) return null;
    return {
      amount: rev.monthlyFare,
      period: (rev.period === "yearly" ? "yearly" : "monthly"),
    };
  }

  async createSubscription(data: SubscriptionInput) {
    const student = await userRepo.findUnique({
      where: { id: data.studentUserId },
      select: { id: true, role: true },
    });
    if (!student || student.role !== "student") {
      throw createServiceError("Student not found", 404);
    }

    await this.getRouteOrThrow(data.routeId);
    await this.validateFarePair(data.routeId, data.pickupStopId, data.dropStopId);

    const existing = await transportSubscriptionRepo.findFirst({
      where: {
        studentUserId: data.studentUserId,
        routeId: data.routeId,
        status: "active",
      },
      select: { id: true },
    });
    if (existing) {
      throw createServiceError(
        "Student already has an active subscription on this route",
        409
      );
    }

    // Resolve fare + period from the matrix and let the caller override either.
    const matrixFare = await this.resolveFareForStops(
      data.routeId,
      data.pickupStopId,
      data.dropStopId
    );

    let monthlyFare = data.monthlyFare;
    let period = data.period;

    if (monthlyFare === undefined) {
      if (!matrixFare) {
        throw createServiceError(
          "No fare is set up for these stops. Add the fare in the route's fare matrix first or pass monthlyFare in the request.",
          400
        );
      }
      monthlyFare = matrixFare.amount;
    }
    if (!period) {
      period = matrixFare?.period ?? "monthly";
    }

    return transportSubscriptionRepo.create({
      data: {
        studentUserId: data.studentUserId,
        routeId: data.routeId,
        pickupStopId: data.pickupStopId,
        dropStopId: data.dropStopId,
        monthlyFare: round2(monthlyFare),
        period,
        startDate: data.startDate ?? new Date(),
        endDate: data.endDate ?? null,
        notes: data.notes || null,
        status: "active",
      },
      include: {
        student: { select: { id: true, fullname: true, username: true, phone: true } },
        route: { select: { id: true, name: true } },
        pickupStop: { include: { location: true } },
        dropStop: { include: { location: true } },
      },
    });
  }

  async updateSubscription(id: string, data: SubscriptionUpdate) {
    const sub = await transportSubscriptionRepo.findUnique({ where: { id } });
    if (!sub) throw createServiceError("Subscription not found", 404);

    if (data.pickupStopId || data.dropStopId) {
      const pickup = data.pickupStopId ?? sub.pickupStopId;
      const drop = data.dropStopId ?? sub.dropStopId;
      await this.validateFarePair(sub.routeId, pickup, drop);
    }

    return transportSubscriptionRepo.update({
      where: { id },
      data: {
        ...(data.pickupStopId !== undefined
          ? { pickupStopId: data.pickupStopId }
          : {}),
        ...(data.dropStopId !== undefined ? { dropStopId: data.dropStopId } : {}),
        ...(data.monthlyFare !== undefined
          ? { monthlyFare: round2(data.monthlyFare) }
          : {}),
        ...(data.period !== undefined ? { period: data.period } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.startDate !== undefined ? { startDate: data.startDate } : {}),
        ...(data.endDate !== undefined ? { endDate: data.endDate } : {}),
        ...(data.notes !== undefined ? { notes: data.notes || null } : {}),
      },
      include: {
        student: { select: { id: true, fullname: true, username: true } },
        route: { select: { id: true, name: true } },
        pickupStop: { include: { location: true } },
        dropStop: { include: { location: true } },
      },
    });
  }

  async cancelSubscription(id: string) {
    const sub = await transportSubscriptionRepo.findUnique({ where: { id } });
    if (!sub) throw createServiceError("Subscription not found", 404);
    return transportSubscriptionRepo.update({
      where: { id },
      data: { status: "cancelled", endDate: new Date() },
    });
  }

  // ── Billing ──────────────────────────────────────────────────────────────
  /**
   * Posts the current month's transport fee to every active subscriber matching
   * the scope. Each subscriber gets an AccountingLedgerEntry on their active
   * admission + a balanced GL JV (DR Student Receivable / CR Transport Fees
   * Income). Subscriptions without an active admission are silently skipped
   * and reported in the response so the accountant can investigate.
   */
  async billActiveSubscriptions(data: BillSubscriptionsInput, actorId: string) {
    const where: GenericMap = { status: "active" };
    if (data.routeId) where.routeId = data.routeId;
    if (data.studentUserIds && data.studentUserIds.length > 0) {
      where.studentUserId = { in: data.studentUserIds };
    }

    const subs = await transportSubscriptionRepo.findMany({
      where,
      include: {
        student: { select: { id: true, fullname: true } },
        route: { select: { id: true, name: true } },
      },
    });

    if (subs.length === 0) {
      throw createServiceError(
        "No active subscriptions matched the billing scope",
        400
      );
    }

    const chargeDate = data.chargeDate ?? new Date();
    const monthLabel =
      data.monthLabel?.trim() ||
      chargeDate.toLocaleString("en-US", { month: "long", year: "numeric" });

    return transportPrisma.$transaction(async (tx: any) => {
      const fiscalYearId = await resolveCurrentFiscalYearId(tx);
      const bsYear = new Date().getFullYear() + 57;
      // Not switched to the shared voucher-sequence helper: that helper's
      // seed step scans JournalEntry.voucherNumber for the historical max,
      // but this "TRP" batch tag has always lived in JournalEntry.reference
      // instead — reusing it as-is would restart this counter at 1 and
      // silently collide with pre-existing TRP- reference values (reference
      // has no unique constraint, so that would go unnoticed). This is a
      // narrower, isolated race than the JV voucherNumber one below (it only
      // matters if billActiveSubscriptions runs concurrently with itself,
      // and duplicates here don't corrupt any accounting data — reference
      // is just a display tag) — left as-is rather than introducing a
      // seed mismatch to "fix" it.
      const prefix = `TRP-${bsYear}`;
      const last = await tx.journalEntry.findFirst({
        where: { reference: { startsWith: prefix } },
        orderBy: { reference: "desc" },
      });
      let next = 1;
      if (last?.reference) {
        const parts = (last.reference as string).split("-");
        const n = parseInt(parts[parts.length - 1] || "0", 10);
        if (!isNaN(n)) next = n + 1;
      }
      const batchReference = `${prefix}-${String(next).padStart(4, "0")}`;

      const arAccount = await tx.account.findFirst({
        where: { code: GL_CODE_STUDENT_RECEIVABLE, isActive: true },
        select: { id: true, name: true },
      });
      const incomeAccount = await tx.account.findFirst({
        where: { code: GL_CODE_TRANSPORT_INCOME, isActive: true },
        select: { id: true, name: true },
      });

      let billed = 0;
      let totalAmount = 0;
      const skipped: Array<{
        subscriptionId: string;
        studentUserId: string;
        reason: string;
      }> = [];

      for (const sub of subs) {
        const subPeriod: "monthly" | "yearly" =
          sub.period === "yearly" ? "yearly" : "monthly";
        const amount = round2(sub.monthlyFare || 0);
        if (amount <= 0) {
          skipped.push({
            subscriptionId: sub.id,
            studentUserId: sub.studentUserId,
            reason: "Subscription has no fare amount set",
          });
          continue;
        }

        // Yearly subscriptions are charged ONCE per academic year (BS calendar).
        // The marker on the subscription itself prevents duplicate charges if
        // monthly billing is re-run within the same year.
        if (subPeriod === "yearly" && sub.lastYearlyBilledYear === bsYear) {
          skipped.push({
            subscriptionId: sub.id,
            studentUserId: sub.studentUserId,
            reason: `Already billed yearly transport fare for BS ${bsYear}`,
          });
          continue;
        }

        const admission = await tx.accountingAdmission.findFirst({
          where: { studentUserId: sub.studentUserId, status: "active" },
          orderBy: [{ admissionDate: "desc" }, { createdAt: "desc" }],
        });
        if (!admission) {
          skipped.push({
            subscriptionId: sub.id,
            studentUserId: sub.studentUserId,
            reason: "Student has no active accounting admission",
          });
          continue;
        }

        // Description swaps to an annual phrasing for yearly fares so the receipt
        // copy on the student ledger reads correctly.
        const periodLabel =
          subPeriod === "yearly"
            ? `Annual ${bsYear} BS`
            : monthLabel;
        const description = `Transport fee — ${periodLabel} · ${sub.route?.name ?? "Route"}`;
        const runningBalance = round2(admission.currentBalance + amount);
        await tx.accountingLedgerEntry.create({
          data: {
            admissionId: admission.id,
            studentUserId: sub.studentUserId,
            classId: admission.classId,
            sectionId: admission.sectionId || null,
            batchId: admission.batchId || null,
            academicYear: admission.academicYear,
            entryType: "charge",
            headKey: "transport",
            description,
            amount,
            runningBalance,
            entryDate: chargeDate,
            metadata: {
              source: "transport",
              subscriptionId: sub.id,
              routeId: sub.routeId,
              period: subPeriod,
              periodLabel,
              monthLabel,
              bsYear,
              batchReference,
              notes: data.notes || null,
            },
            createdBy: actorId,
            fiscalYearId,
          },
        });

        await tx.accountingAdmission.update({
          where: { id: admission.id },
          data: {
            totalCharges: round2(admission.totalCharges + amount),
            currentBalance: runningBalance,
            updatedBy: actorId,
          },
        });

        // Mark yearly subscriptions as billed for this BS year so they're skipped
        // on subsequent monthly billing runs until the year flips.
        if (subPeriod === "yearly") {
          await tx.transportSubscription.update({
            where: { id: sub.id },
            data: { lastYearlyBilledYear: bsYear },
          });
        }

        if (arAccount && incomeAccount) {
          // One JV per student so partyType=STUDENT lines remain individual.
          const voucherNumber = await nextVoucherNumber(tx, getCurrentSchoolId(), "JV");

          await tx.journalEntry.create({
            data: {
              voucherNumber,
              voucherType: "JV",
              date: chargeDate,
              memo: `Transport fee — ${sub.student?.fullname ?? "Student"}`,
              narration: description,
              reference: batchReference,
              sourceType: "transport_billing",
              sourceId: sub.id,
              isPosted: true,
              createdById: actorId,
              fiscalYearId,
              lines: {
                create: [
                  {
                    accountId: arAccount.id,
                    debit: amount,
                    credit: 0,
                    description: `${description} — ${sub.student?.fullname ?? ""}`,
                    partyType: "STUDENT",
                    partyId: sub.studentUserId,
                    partyLabel: sub.student?.fullname ?? "Student",
                  },
                  {
                    accountId: incomeAccount.id,
                    debit: 0,
                    credit: amount,
                    description: incomeAccount.name,
                  },
                ],
              },
            },
          });
        }

        billed += 1;
        totalAmount = round2(totalAmount + amount);
      }

      return {
        batchReference,
        monthLabel,
        billed,
        skipped,
        totalAmount,
      };
    });
  }
}

export const transportService = new TransportService();
