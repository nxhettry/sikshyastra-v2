import { apiClient } from "@/lib/api/client";

export type TransportStaffRole = "driver" | "conductor" | "helper";
export type TransportVehicleType = "bus" | "mini_bus" | "van" | "jeep" | "car" | "other";
export type SubscriptionStatus = "active" | "paused" | "cancelled";
export type FarePeriod = "monthly" | "yearly";

export interface TransportLocation {
  id: string;
  name: string;
  nameNp?: string | null;
  district?: string | null;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RouteListItem {
  id: string;
  name: string;
  code?: string | null;
  startLocation: TransportLocation;
  endLocation: TransportLocation;
  distanceKm?: number | null;
  estimatedMinutes?: number | null;
  isActive: boolean;
  _count: {
    stops: number;
    subscriptions: number;
    vehicles: number;
  };
}

export interface RouteStop {
  id: string;
  routeId: string;
  locationId: string;
  sequence: number;
  pickupTime?: string | null;
  dropTime?: string | null;
  notes?: string | null;
  location: TransportLocation;
}

export interface RouteFare {
  id: string;
  routeId: string;
  fromStopId: string;
  toStopId: string;
  // Amount per period; "monthlyFare" name kept for backwards-compat with the
  // existing column. Semantically: amount × period.
  monthlyFare: number;
  period: FarePeriod;
  oneWayFare?: number | null;
  twoWayFare?: number | null;
  notes?: string | null;
}

export interface RouteDetail {
  id: string;
  name: string;
  code?: string | null;
  description?: string | null;
  distanceKm?: number | null;
  estimatedMinutes?: number | null;
  isActive: boolean;
  startLocation: TransportLocation;
  endLocation: TransportLocation;
  stops: RouteStop[];
  fares: RouteFare[];
  vehicles: TransportVehicle[];
}

export interface TransportStaff {
  id: string;
  userId?: string | null;
  fullname: string;
  phone: string;
  role: TransportStaffRole;
  licenseNumber?: string | null;
  licenseExpiry?: string | null;
  joinedOn?: string | null;
  address?: string | null;
  emergencyContact?: string | null;
  notes?: string | null;
  isActive: boolean;
  user?: { id: string; fullname: string; username: string; email?: string | null } | null;
  assignments?: Array<{
    id: string;
    role: TransportStaffRole;
    vehicle: { id: string; registrationNo: string; nickname?: string | null };
  }>;
  generatedPassword?: string;
  generatedUsername?: string;
}

export interface TransportVehicle {
  id: string;
  registrationNo: string;
  nickname?: string | null;
  vehicleType: TransportVehicleType;
  seatCapacity: number;
  manufacturer?: string | null;
  modelName?: string | null;
  modelYear?: number | null;
  color?: string | null;
  bluebookNumber?: string | null;
  insuranceProvider?: string | null;
  insuranceExpiry?: string | null;
  permitExpiry?: string | null;
  pollutionExpiry?: string | null;
  notes?: string | null;
  isActive: boolean;
  routeId?: string | null;
  route?: { id: string; name: string; code?: string | null } | null;
  staffAssignments?: Array<{
    id: string;
    role: TransportStaffRole;
    staff: TransportStaff;
  }>;
}

export interface TransportSubscription {
  id: string;
  studentUserId: string;
  routeId: string;
  pickupStopId: string;
  dropStopId: string;
  // Snapshot amount + period at subscribe time.
  monthlyFare: number;
  period: FarePeriod;
  lastYearlyBilledYear?: number | null;
  startDate: string;
  endDate?: string | null;
  status: SubscriptionStatus;
  notes?: string | null;
  student?: {
    id: string;
    fullname: string;
    username: string;
    phone: string;
  };
  route?: { id: string; name: string; code?: string | null };
  pickupStop?: RouteStop;
  dropStop?: RouteStop;
}

export interface BillingResult {
  batchReference: string;
  monthLabel: string;
  billed: number;
  totalAmount: number;
  skipped: Array<{
    subscriptionId: string;
    studentUserId: string;
    reason: string;
  }>;
}

export interface LocationInput {
  name: string;
  nameNp?: string;
  district?: string;
  description?: string;
  isActive?: boolean;
}

export interface RouteInput {
  name: string;
  code?: string;
  startLocationId: string;
  endLocationId: string;
  description?: string;
  distanceKm?: number;
  estimatedMinutes?: number;
  isActive?: boolean;
  stops?: Array<{
    locationId: string;
    sequence: number;
    pickupTime?: string;
    dropTime?: string;
  }>;
}

export interface FareInput {
  fromStopId: string;
  toStopId: string;
  monthlyFare: number;
  period: FarePeriod;
  oneWayFare?: number;
  twoWayFare?: number;
  notes?: string;
}

export interface VehicleInput {
  registrationNo: string;
  nickname?: string;
  vehicleType: TransportVehicleType;
  seatCapacity: number;
  manufacturer?: string;
  modelName?: string;
  modelYear?: number;
  color?: string;
  bluebookNumber?: string;
  insuranceProvider?: string;
  insuranceExpiry?: string;
  permitExpiry?: string;
  pollutionExpiry?: string;
  notes?: string;
  routeId?: string | null;
  isActive?: boolean;
}

export interface StaffInput {
  userId?: string;
  newUser?: {
    fullname: string;
    phone: string;
    email?: string;
    address?: string;
    password?: string;
  };
  fullname?: string;
  phone?: string;
  role: TransportStaffRole;
  licenseNumber?: string;
  licenseExpiry?: string;
  joinedOn?: string;
  address?: string;
  emergencyContact?: string;
  notes?: string;
}

export interface SubscriptionInput {
  studentUserId: string;
  routeId: string;
  pickupStopId: string;
  dropStopId: string;
  monthlyFare?: number;
  period?: FarePeriod;
  startDate?: string;
  endDate?: string;
  notes?: string;
}

export interface BillSubscriptionsInput {
  routeId?: string;
  studentUserIds?: string[];
  monthLabel?: string;
  chargeDate?: string;
  notes?: string;
}

class TransportApi {
  // Locations
  listLocations(params?: { search?: string; isActive?: boolean }) {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (typeof params?.isActive === "boolean") q.set("isActive", String(params.isActive));
    const qs = q.toString();
    return apiClient.get<{ locations: TransportLocation[]; total: number }>(
      `/transport/locations${qs ? `?${qs}` : ""}`
    );
  }
  createLocation(data: LocationInput) {
    return apiClient.post<TransportLocation>("/transport/locations", data);
  }
  updateLocation(id: string, data: Partial<LocationInput>) {
    return apiClient.put<TransportLocation>(`/transport/locations/${id}`, data);
  }
  deleteLocation(id: string) {
    return apiClient.delete(`/transport/locations/${id}`);
  }

  // Routes
  listRoutes(params?: {
    search?: string;
    isActive?: boolean;
    limit?: number;
    offset?: number;
    page?: number;
  }) {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (typeof params?.isActive === "boolean") q.set("isActive", String(params.isActive));
    if (params?.limit !== undefined) q.set("limit", String(params.limit));
    if (params?.offset !== undefined) q.set("offset", String(params.offset));
    if (params?.page !== undefined) q.set("page", String(params.page));
    const qs = q.toString();
    return apiClient.get<{
      routes: RouteListItem[];
      total: number;
      pagination: {
        limit: number;
        offset: number;
        page: number;
        total: number;
        totalPages: number;
      };
    }>(`/transport/routes${qs ? `?${qs}` : ""}`);
  }
  getRoute(id: string) {
    return apiClient.get<RouteDetail>(`/transport/routes/${id}`);
  }
  createRoute(data: RouteInput) {
    return apiClient.post(`/transport/routes`, data);
  }
  updateRoute(id: string, data: Partial<RouteInput>) {
    return apiClient.put(`/transport/routes/${id}`, data);
  }
  deleteRoute(id: string) {
    return apiClient.delete(`/transport/routes/${id}`);
  }

  // Stops
  addStop(routeId: string, data: {
    locationId: string;
    sequence?: number;
    pickupTime?: string;
    dropTime?: string;
    notes?: string;
  }) {
    return apiClient.post<RouteStop>(`/transport/routes/${routeId}/stops`, data);
  }
  updateStop(routeId: string, stopId: string, data: Partial<RouteStop>) {
    return apiClient.put<RouteStop>(`/transport/routes/${routeId}/stops/${stopId}`, data);
  }
  deleteStop(routeId: string, stopId: string) {
    return apiClient.delete(`/transport/routes/${routeId}/stops/${stopId}`);
  }
  reorderStops(routeId: string, order: string[]) {
    return apiClient.post<RouteStop[]>(`/transport/routes/${routeId}/stops/reorder`, { order });
  }

  // Fares
  upsertFare(routeId: string, data: FareInput) {
    return apiClient.post<RouteFare>(`/transport/routes/${routeId}/fares`, data);
  }
  upsertFaresBulk(routeId: string, fares: FareInput[]) {
    return apiClient.post<RouteFare[]>(`/transport/routes/${routeId}/fares/bulk`, { fares });
  }
  deleteFare(routeId: string, fareId: string) {
    return apiClient.delete(`/transport/routes/${routeId}/fares/${fareId}`);
  }

  // Vehicles
  listVehicles(params?: { search?: string; routeId?: string; isActive?: boolean }) {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.routeId) q.set("routeId", params.routeId);
    if (typeof params?.isActive === "boolean") q.set("isActive", String(params.isActive));
    const qs = q.toString();
    return apiClient.get<{ vehicles: TransportVehicle[]; total: number }>(
      `/transport/vehicles${qs ? `?${qs}` : ""}`
    );
  }
  createVehicle(data: VehicleInput) {
    return apiClient.post<TransportVehicle>("/transport/vehicles", data);
  }
  updateVehicle(id: string, data: Partial<VehicleInput>) {
    return apiClient.put<TransportVehicle>(`/transport/vehicles/${id}`, data);
  }
  deleteVehicle(id: string) {
    return apiClient.delete(`/transport/vehicles/${id}`);
  }

  // Staff
  listStaff(params?: {
    search?: string;
    role?: TransportStaffRole;
    isActive?: boolean;
    limit?: number;
    offset?: number;
    page?: number;
  }) {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.role) q.set("role", params.role);
    if (typeof params?.isActive === "boolean") q.set("isActive", String(params.isActive));
    if (params?.limit !== undefined) q.set("limit", String(params.limit));
    if (params?.offset !== undefined) q.set("offset", String(params.offset));
    if (params?.page !== undefined) q.set("page", String(params.page));
    const qs = q.toString();
    return apiClient.get<{
      staff: TransportStaff[];
      total: number;
      pagination: {
        limit: number;
        offset: number;
        page: number;
        total: number;
        totalPages: number;
      };
    }>(`/transport/staff${qs ? `?${qs}` : ""}`);
  }
  createStaff(data: StaffInput) {
    return apiClient.post<TransportStaff>("/transport/staff", data);
  }
  updateStaff(id: string, data: Partial<StaffInput>) {
    return apiClient.put<TransportStaff>(`/transport/staff/${id}`, data);
  }
  deleteStaff(id: string) {
    return apiClient.delete(`/transport/staff/${id}`);
  }
  assignStaff(data: {
    staffId: string;
    vehicleId: string;
    role: TransportStaffRole;
    assignedFrom?: string;
    notes?: string;
  }) {
    return apiClient.post("/transport/staff/assignments", data);
  }
  unassignStaff(assignmentId: string) {
    return apiClient.delete(`/transport/staff/assignments/${assignmentId}`);
  }

  // Subscriptions
  listSubscriptions(params?: {
    routeId?: string;
    studentUserId?: string;
    status?: SubscriptionStatus;
    search?: string;
  }) {
    const q = new URLSearchParams();
    if (params?.routeId) q.set("routeId", params.routeId);
    if (params?.studentUserId) q.set("studentUserId", params.studentUserId);
    if (params?.status) q.set("status", params.status);
    if (params?.search) q.set("search", params.search);
    const qs = q.toString();
    return apiClient.get<{ subscriptions: TransportSubscription[]; total: number }>(
      `/transport/subscriptions${qs ? `?${qs}` : ""}`
    );
  }
  createSubscription(data: SubscriptionInput) {
    return apiClient.post<TransportSubscription>("/transport/subscriptions", data);
  }
  updateSubscription(id: string, data: Partial<SubscriptionInput> & { status?: SubscriptionStatus }) {
    return apiClient.put<TransportSubscription>(`/transport/subscriptions/${id}`, data);
  }
  cancelSubscription(id: string) {
    return apiClient.post(`/transport/subscriptions/${id}/cancel`, {});
  }
  billSubscriptions(data: BillSubscriptionsInput) {
    return apiClient.post<BillingResult>("/transport/subscriptions/bill", data);
  }
}

export const transportApi = new TransportApi();
