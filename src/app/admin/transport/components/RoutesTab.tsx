"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Route as RouteIcon,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Trash2,
  ChevronUp,
  ChevronDown,
  MapPin,
  Bus,
  Users,
  Ruler,
  Clock,
  Search,
  Settings2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";

import { transportApi, type RouteDetail, type RouteListItem } from "@/service/transport/api";
import { LocationQuickCreate } from "./LocationQuickCreate";

interface Props {
  openRouteId: string | null;
  onOpenRoute: (id: string) => void;
  onCloseRoute: () => void;
}

export function RoutesTab({ openRouteId, onOpenRoute, onCloseRoute }: Props) {
  if (openRouteId) {
    return <RouteDetailView routeId={openRouteId} onBack={onCloseRoute} />;
  }
  return <RouteList onOpenRoute={onOpenRoute} />;
}

// ─── List + create ───────────────────────────────────────────────────────────
const EMPTY_ROUTE_FORM = {
  name: "",
  code: "",
  startLocationId: "",
  endLocationId: "",
  distanceKm: "",
  estimatedMinutes: "",
  description: "",
};

const ROUTES_PAGE_SIZE = 24;

function RouteList({ onOpenRoute }: { onOpenRoute: (id: string) => void }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [creatorOpen, setCreatorOpen] = useState(false);

  // Debounce search so we don't fire a request on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const { data: routesData, isLoading } = useQuery({
    queryKey: ["transport", "routes", debouncedSearch, page],
    queryFn: () =>
      transportApi.listRoutes({
        search: debouncedSearch || undefined,
        limit: ROUTES_PAGE_SIZE,
        page,
      }),
    staleTime: 30_000,
  });
  const routes = routesData?.routes ?? [];
  const pagination = routesData?.pagination;
  // Server already filters by name/code; we still allow start/end location matches
  // client-side as a UX bonus on the current page (locations aren't part of the
  // backend search index).
  const filteredRoutes = useMemo(() => {
    if (!debouncedSearch) return routes;
    const q = debouncedSearch.toLowerCase();
    return routes.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.code || "").toLowerCase().includes(q) ||
        r.startLocation.name.toLowerCase().includes(q) ||
        r.endLocation.name.toLowerCase().includes(q)
    );
  }, [routes, debouncedSearch]);

  const deleteMut = useMutation({
    mutationFn: (id: string) => transportApi.deleteRoute(id),
    onSuccess: () => {
      toast.success("Route deleted");
      // Invalidate every paginated `routes` slice — the cache key now embeds
      // search and page, so a prefix match catches them all.
      queryClient.invalidateQueries({ queryKey: ["transport", "routes"] });
    },
    onError: (e: any) => toast.error(e?.message || "Failed to delete route"),
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Routes</h2>
          <p className="text-xs text-gray-500">
            Each route can have intermediate stops and a per-pair fare matrix.
          </p>
        </div>
        <Button
          onClick={() => setCreatorOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 shadow-sm"
        >
          <Plus className="w-4 h-4 mr-1.5" /> New route
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search routes, codes, or locations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8"
        />
      </div>

      {/* List */}
      {isLoading ? (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-12 text-center text-gray-400 text-sm">
          <Loader2 className="w-6 h-6 animate-spin inline-block mr-2" />
          Loading routes...
        </div>
      ) : routes.length === 0 ? (
        <EmptyRoutesState onCreate={() => setCreatorOpen(true)} />
      ) : filteredRoutes.length === 0 ? (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-12 text-center text-gray-400">
          <Search className="w-7 h-7 opacity-30 mx-auto mb-2" />
          <p className="text-sm">
            No routes match &ldquo;{search}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRoutes.map((r) => (
            <RouteCard
              key={r.id}
              route={r}
              onOpen={() => onOpenRoute(r.id)}
              onDelete={() => {
                if (confirm(`Delete route "${r.name}"?`)) {
                  deleteMut.mutate(r.id);
                }
              }}
              isDeleting={deleteMut.isPending && deleteMut.variables === r.id}
            />
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
          <span>
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} routes)
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-7 text-xs"
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages || isLoading}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="h-7 text-xs"
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <RouteCreatorSheet
        open={creatorOpen}
        onClose={() => setCreatorOpen(false)}
      />
    </div>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────────
function EmptyRoutesState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-12 text-center">
      <div className="mx-auto w-14 h-14 rounded-full bg-indigo-50 flex items-center justify-center mb-3">
        <RouteIcon className="w-7 h-7 text-indigo-600" />
      </div>
      <h3 className="text-base font-semibold text-gray-900">
        No routes yet
      </h3>
      <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
        Create your first route by choosing a start and end location. You can add
        intermediate stops and fare amounts after.
      </p>
      <Button
        onClick={onCreate}
        className="mt-4 bg-indigo-600 hover:bg-indigo-700"
      >
        <Plus className="w-4 h-4 mr-1.5" /> Create route
      </Button>
    </div>
  );
}

// ─── Route card ─────────────────────────────────────────────────────────────
function RouteCard({
  route,
  onOpen,
  onDelete,
  isDeleting,
}: {
  route: RouteListItem;
  onOpen: () => void;
  onDelete: () => void;
  isDeleting: boolean;
}) {
  return (
    <div className="group bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden hover:shadow-md hover:border-indigo-200 transition-all">
      {/* Header strip */}
      <div className="h-1.5 bg-gradient-to-r from-indigo-500 via-violet-500 to-fuchsia-500" />

      <div className="p-4 space-y-3">
        {/* Title + code + status */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-gray-900 text-sm truncate">
              {route.name}
            </h3>
            <div className="flex items-center gap-2 mt-0.5">
              {route.code && (
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider">
                  {route.code}
                </span>
              )}
              {route.isActive ? (
                <Badge
                  variant="secondary"
                  className="bg-emerald-50 text-emerald-700 border-emerald-100 px-1.5 py-0 text-[10px]"
                >
                  Active
                </Badge>
              ) : (
                <Badge
                  variant="secondary"
                  className="bg-gray-100 text-gray-500 px-1.5 py-0 text-[10px]"
                >
                  Inactive
                </Badge>
              )}
            </div>
          </div>
          <button
            onClick={onDelete}
            disabled={isDeleting}
            className="p-1.5 text-gray-300 hover:text-red-600 hover:bg-red-50 rounded-md opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-40"
            title="Delete route"
          >
            {isDeleting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {/* Endpoints */}
        <div className="rounded-lg border border-gray-100 bg-gray-50/40 p-2.5">
          <div className="flex items-center gap-2 text-xs">
            <div className="flex flex-col items-center pt-0.5">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <span className="w-px flex-1 bg-gray-200 my-0.5" style={{ minHeight: 14 }} />
              <span className="w-2 h-2 rounded-full bg-fuchsia-500" />
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="truncate font-medium text-gray-800">
                {route.startLocation.name}
                {route.startLocation.district && (
                  <span className="text-gray-400 font-normal text-[11px]">
                    {" · "}{route.startLocation.district}
                  </span>
                )}
              </div>
              <div className="truncate font-medium text-gray-800">
                {route.endLocation.name}
                {route.endLocation.district && (
                  <span className="text-gray-400 font-normal text-[11px]">
                    {" · "}{route.endLocation.district}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2">
          <StatChip
            icon={MapPin}
            value={route._count.stops}
            label="stops"
            tone="indigo"
          />
          <StatChip
            icon={Bus}
            value={route._count.vehicles}
            label="vehicles"
            tone="amber"
          />
          <StatChip
            icon={Users}
            value={route._count.subscriptions}
            label="students"
            tone="emerald"
          />
        </div>

        {/* Optional distance / time */}
        {(route.distanceKm || route.estimatedMinutes) && (
          <div className="flex items-center gap-3 text-[11px] text-gray-500">
            {route.distanceKm ? (
              <span className="inline-flex items-center gap-1">
                <Ruler className="w-3 h-3" /> {route.distanceKm} km
              </span>
            ) : null}
            {route.estimatedMinutes ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> {route.estimatedMinutes} min
              </span>
            ) : null}
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 border-t border-gray-100">
          <Button
            onClick={onOpen}
            variant="outline"
            className="w-full justify-between text-xs h-8 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700"
          >
            <span className="inline-flex items-center gap-1.5">
              <Settings2 className="w-3.5 h-3.5" /> Manage stops &amp; fares
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function StatChip({
  icon: Icon,
  value,
  label,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  value: number;
  label: string;
  tone: "indigo" | "amber" | "emerald";
}) {
  const tones = {
    indigo: "bg-indigo-50 text-indigo-700",
    amber: "bg-amber-50 text-amber-700",
    emerald: "bg-emerald-50 text-emerald-700",
  } as const;
  return (
    <div className={`rounded-md ${tones[tone]} px-2 py-1.5 text-center`}>
      <div className="flex items-center justify-center gap-1 font-semibold text-sm">
        <Icon className="w-3.5 h-3.5" />
        {value}
      </div>
      <div className="text-[10px] uppercase tracking-wider opacity-70">
        {label}
      </div>
    </div>
  );
}

// ─── Route creator (Sheet) ──────────────────────────────────────────────────
function RouteCreatorSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY_ROUTE_FORM);

  const { data: locsData, isFetching: locsFetching } = useQuery({
    queryKey: ["transport", "locations", "active"],
    queryFn: () => transportApi.listLocations({ isActive: true }),
    enabled: open,
    staleTime: 60_000,
  });
  const locations = locsData?.locations ?? [];

  const createMut = useMutation({
    mutationFn: () =>
      transportApi.createRoute({
        name: form.name.trim(),
        code: form.code.trim() || undefined,
        startLocationId: form.startLocationId,
        endLocationId: form.endLocationId,
        distanceKm: form.distanceKm ? Number(form.distanceKm) : undefined,
        estimatedMinutes: form.estimatedMinutes
          ? Number(form.estimatedMinutes)
          : undefined,
        description: form.description.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Route created");
      setForm(EMPTY_ROUTE_FORM);
      queryClient.invalidateQueries({ queryKey: ["transport", "routes"] });
      onClose();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to create route"),
  });

  const valid =
    form.name.trim() &&
    form.startLocationId &&
    form.endLocationId &&
    form.startLocationId !== form.endLocationId;

  // Reset form when sheet closes so re-opening starts fresh.
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setForm(EMPTY_ROUTE_FORM);
      onClose();
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-md flex flex-col p-0"
      >
        <SheetHeader className="px-5 py-4 border-b border-gray-100 shrink-0">
          <SheetTitle className="flex items-center gap-2 text-base">
            <RouteIcon className="w-4 h-4 text-indigo-600" /> Create a route
          </SheetTitle>
          <SheetDescription className="text-xs">
            Pick a start and end location. You can add intermediate stops and
            fare amounts after the route is created.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Name + code */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Route name *</Label>
              <Input
                autoFocus
                placeholder="e.g. Jhapa – Kathmandu"
                value={form.name}
                onChange={(e) =>
                  setForm((s) => ({ ...s, name: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Code</Label>
              <Input
                placeholder="R-001"
                value={form.code}
                onChange={(e) =>
                  setForm((s) => ({ ...s, code: e.target.value }))
                }
              />
            </div>
          </div>

          {/* Start */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block" />
                Start location *
              </Label>
              <LocationQuickCreate
                onCreated={(loc) =>
                  setForm((s) => ({ ...s, startLocationId: loc.id }))
                }
                triggerLabel="Add new"
              />
            </div>
            <LocationSelect
              value={form.startLocationId}
              onChange={(v) =>
                setForm((s) => ({ ...s, startLocationId: v }))
              }
              locations={locations}
              loading={locsFetching && locations.length === 0}
              placeholder="Where does the bus start?"
              disabledIds={form.endLocationId ? [form.endLocationId] : []}
            />
          </div>

          {/* End */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-fuchsia-500 inline-block" />
                End location *
              </Label>
              <LocationQuickCreate
                onCreated={(loc) =>
                  setForm((s) => ({ ...s, endLocationId: loc.id }))
                }
                triggerLabel="Add new"
              />
            </div>
            <LocationSelect
              value={form.endLocationId}
              onChange={(v) =>
                setForm((s) => ({ ...s, endLocationId: v }))
              }
              locations={locations}
              loading={locsFetching && locations.length === 0}
              placeholder="Where does it end?"
              disabledIds={form.startLocationId ? [form.startLocationId] : []}
            />
            {form.startLocationId &&
              form.endLocationId &&
              form.startLocationId === form.endLocationId && (
                <p className="text-[11px] text-red-500">
                  Start and end must be different locations.
                </p>
              )}
          </div>

          {/* Distance + time */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                <Ruler className="w-3 h-3 text-gray-400" /> Distance (km)
              </Label>
              <Input
                type="number"
                min={0}
                placeholder="Optional"
                value={form.distanceKm}
                onChange={(e) =>
                  setForm((s) => ({ ...s, distanceKm: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                <Clock className="w-3 h-3 text-gray-400" /> Est. time (min)
              </Label>
              <Input
                type="number"
                min={0}
                placeholder="Optional"
                value={form.estimatedMinutes}
                onChange={(e) =>
                  setForm((s) => ({ ...s, estimatedMinutes: e.target.value }))
                }
              />
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1">
            <Label className="text-xs">Description / notes</Label>
            <Textarea
              rows={3}
              placeholder="Optional — landmarks, schedule notes, anything for the operator."
              value={form.description}
              onChange={(e) =>
                setForm((s) => ({ ...s, description: e.target.value }))
              }
              className="resize-none"
            />
          </div>

          {/* Hint */}
          <div className="rounded-lg bg-blue-50/60 border border-blue-100 p-3 text-[11px] text-blue-700 leading-relaxed">
            <strong>Tip:</strong> after creating, open the route to add stops
            between the start and end. The fare matrix will appear automatically
            so you can set fares for any pickup-drop pair.
          </div>
        </div>

        <SheetFooter className="px-5 py-3 border-t border-gray-100 shrink-0 flex-row gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button
            onClick={() => createMut.mutate()}
            disabled={!valid || createMut.isPending}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700"
          >
            {createMut.isPending && (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            )}
            Create route
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// Small wrapper that renders a friendly Select with a loading/empty state.
function LocationSelect({
  value,
  onChange,
  locations,
  loading,
  placeholder,
  disabledIds = [],
}: {
  value: string;
  onChange: (id: string) => void;
  locations: Array<{ id: string; name: string; district?: string | null }>;
  loading: boolean;
  placeholder: string;
  disabledIds?: string[];
}) {
  if (loading) {
    return (
      <div className="h-10 rounded-md border border-gray-200 px-3 flex items-center text-xs text-gray-400">
        <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />
        Loading locations...
      </div>
    );
  }
  if (locations.length === 0) {
    return (
      <div className="h-10 rounded-md border border-dashed border-gray-300 px-3 flex items-center text-xs text-gray-500">
        No locations yet — use &ldquo;Add new&rdquo; above.
      </div>
    );
  }
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {locations.map((l) => (
          <SelectItem
            key={l.id}
            value={l.id}
            disabled={disabledIds.includes(l.id)}
          >
            <span>{l.name}</span>
            {l.district && (
              <span className="text-gray-400 text-[11px] ml-1">
                · {l.district}
              </span>
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

// ─── Route detail with stops + fare matrix ──────────────────────────────────
function RouteDetailView({
  routeId,
  onBack,
}: {
  routeId: string;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["transport", "route", routeId],
    queryFn: () => transportApi.getRoute(routeId),
    staleTime: 15_000,
  });

  const route = data;

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["transport", "route", routeId] });

  if (isLoading || !route) {
    return (
      <div className="p-10 text-center text-gray-400">
        <Loader2 className="w-5 h-5 animate-spin inline-block mr-2" />
        Loading route...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to routes
        </Button>
        <div className="text-right">
          <h2 className="text-xl font-bold text-gray-900">{route.name}</h2>
          <p className="text-xs text-gray-500">
            {route.startLocation.name} → {route.endLocation.name}
            {route.code ? ` · ${route.code}` : ""}
          </p>
        </div>
      </div>

      <StopsCard route={route} onChange={invalidate} />
      <FareMatrixCard route={route} onChange={invalidate} />
    </div>
  );
}

function StopsCard({
  route,
  onChange,
}: {
  route: RouteDetail;
  onChange: () => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [newStop, setNewStop] = useState({
    locationId: "",
    sequence: "",
    pickupTime: "",
    dropTime: "",
  });

  // Once enabled, keep fetching so quick-creates trigger a re-render with the
  // freshly-invalidated cache and the new location shows up in the dropdown.
  const { data: locsData, isFetching: locsFetching } = useQuery({
    queryKey: ["transport", "locations", "active"],
    queryFn: () => transportApi.listLocations({ isActive: true }),
    enabled: showAdd,
    staleTime: 60_000,
  });
  const availableLocations = useMemo(() => {
    const used = new Set(route.stops.map((s) => s.locationId));
    return (locsData?.locations ?? []).filter((l) => !used.has(l.id));
  }, [locsData, route.stops]);

  const addMut = useMutation({
    mutationFn: () =>
      transportApi.addStop(route.id, {
        locationId: newStop.locationId,
        sequence: newStop.sequence ? Number(newStop.sequence) : undefined,
        pickupTime: newStop.pickupTime || undefined,
        dropTime: newStop.dropTime || undefined,
      }),
    onSuccess: () => {
      toast.success("Stop added");
      setNewStop({ locationId: "", sequence: "", pickupTime: "", dropTime: "" });
      setShowAdd(false);
      onChange();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to add stop"),
  });

  const deleteMut = useMutation({
    mutationFn: (stopId: string) => transportApi.deleteStop(route.id, stopId),
    onSuccess: () => {
      toast.success("Stop removed");
      onChange();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to remove stop"),
  });

  const moveMut = useMutation({
    mutationFn: (order: string[]) => transportApi.reorderStops(route.id, order),
    onSuccess: () => onChange(),
    onError: (e: any) => toast.error(e?.message || "Failed to reorder"),
  });

  const move = (idx: number, dir: -1 | 1) => {
    const newOrder = [...route.stops]
      .sort((a, b) => a.sequence - b.sequence)
      .map((s) => s.id);
    const target = idx + dir;
    if (target < 0 || target >= newOrder.length) return;
    [newOrder[idx], newOrder[target]] = [newOrder[target], newOrder[idx]];
    moveMut.mutate(newOrder);
  };

  const sortedStops = [...route.stops].sort((a, b) => a.sequence - b.sequence);

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-indigo-600" /> Stops
            <Badge
              variant="secondary"
              className="bg-indigo-50 text-indigo-700 border-indigo-100 px-1.5 py-0 text-[10px]"
            >
              {sortedStops.length}
            </Badge>
          </h3>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Drag-free reorder with the arrows. Start and end are always pinned.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setShowAdd((p) => !p)}
          className="bg-indigo-600 hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4 mr-1.5" /> Add intermediate stop
        </Button>
      </div>

      {showAdd && (
        <div className="p-4 border-b border-gray-100 bg-gradient-to-b from-indigo-50/40 to-transparent space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <div className="md:col-span-3 space-y-1">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Location *</Label>
                <LocationQuickCreate
                  onCreated={(loc) =>
                    setNewStop((s) => ({ ...s, locationId: loc.id }))
                  }
                  triggerLabel="Create new"
                />
              </div>
              {locsFetching && availableLocations.length === 0 ? (
                <div className="h-10 rounded-md border border-gray-200 px-3 flex items-center text-xs text-gray-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin mr-2" />
                  Loading locations...
                </div>
              ) : availableLocations.length === 0 ? (
                <div className="h-10 rounded-md border border-dashed border-gray-300 px-3 flex items-center text-xs text-gray-500">
                  All locations are already in this route — create a new one.
                </div>
              ) : (
                <Select
                  value={newStop.locationId}
                  onValueChange={(v) =>
                    setNewStop((s) => ({ ...s, locationId: v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Pick a location" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableLocations.map((l) => (
                      <SelectItem key={l.id} value={l.id}>
                        <span>{l.name}</span>
                        {l.district && (
                          <span className="text-gray-400 text-[11px] ml-1">
                            · {l.district}
                          </span>
                        )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Position</Label>
              <Input
                type="number"
                min={2}
                max={sortedStops.length}
                placeholder={`${Math.max(2, sortedStops.length)}`}
                value={newStop.sequence}
                onChange={(e) =>
                  setNewStop((s) => ({ ...s, sequence: e.target.value }))
                }
              />
              <p className="text-[10px] text-gray-400">
                Default: just before the end.
              </p>
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                <Clock className="w-3 h-3 text-gray-400" /> Pickup
              </Label>
              <Input
                type="time"
                value={newStop.pickupTime}
                onChange={(e) =>
                  setNewStop((s) => ({ ...s, pickupTime: e.target.value }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                <Clock className="w-3 h-3 text-gray-400" /> Drop
              </Label>
              <Input
                type="time"
                value={newStop.dropTime}
                onChange={(e) =>
                  setNewStop((s) => ({ ...s, dropTime: e.target.value }))
                }
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setShowAdd(false);
                setNewStop({
                  locationId: "",
                  sequence: "",
                  pickupTime: "",
                  dropTime: "",
                });
              }}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => addMut.mutate()}
              disabled={!newStop.locationId || addMut.isPending}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              {addMut.isPending && (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              )}
              Add stop
            </Button>
          </div>
        </div>
      )}

      <div className="p-4">
        <ol className="space-y-2">
          {sortedStops.map((s, idx) => (
            <li
              key={s.id}
              className="flex items-center gap-3 p-2 border border-gray-100 rounded-lg"
            >
              <div className="flex flex-col gap-0.5">
                <button
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                  className="p-0.5 text-gray-400 hover:text-indigo-600 disabled:opacity-30"
                >
                  <ChevronUp className="w-3 h-3" />
                </button>
                <button
                  disabled={idx === sortedStops.length - 1}
                  onClick={() => move(idx, 1)}
                  className="p-0.5 text-gray-400 hover:text-indigo-600 disabled:opacity-30"
                >
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>
              <span className="w-7 h-7 flex items-center justify-center rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                {s.sequence}
              </span>
              <div className="flex-1">
                <p className="font-medium text-sm text-gray-900">
                  {s.location.name}
                </p>
                <p className="text-[11px] text-gray-500">
                  {s.pickupTime ? `Pickup ${s.pickupTime}` : ""}
                  {s.pickupTime && s.dropTime ? " · " : ""}
                  {s.dropTime ? `Drop ${s.dropTime}` : ""}
                </p>
              </div>
              {sortedStops.length > 2 && (
                <button
                  onClick={() => {
                    if (confirm(`Remove "${s.location.name}" from this route?`)) {
                      deleteMut.mutate(s.id);
                    }
                  }}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                  title="Remove stop"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// Per-cell edit buffer: amount string + period selector.
type FareEdit = { amount: string; period: "monthly" | "yearly" };

function FareMatrixCard({
  route,
  onChange,
}: {
  route: RouteDetail;
  onChange: () => void;
}) {
  const queryClient = useQueryClient();
  const stops = [...route.stops].sort((a, b) => a.sequence - b.sequence);
  const fareKey = (from: string, to: string) => `${from}::${to}`;
  const fareMap = useMemo(() => {
    const m = new Map<
      string,
      { id: string; amount: number; period: "monthly" | "yearly" }
    >();
    for (const f of route.fares) {
      m.set(fareKey(f.fromStopId, f.toStopId), {
        id: f.id,
        amount: f.monthlyFare,
        period: f.period === "yearly" ? "yearly" : "monthly",
      });
    }
    return m;
  }, [route.fares]);

  // Local edit buffer so admin can fill the matrix offline and save in one go.
  // A cell is "pending" when its amount differs from the stored value OR when
  // its period was toggled while keeping the same amount.
  const [edits, setEdits] = useState<Record<string, FareEdit>>({});

  // Update only the amount portion of a cell, preserving (or defaulting) period.
  const setAmount = (key: string, amount: string, existingPeriod: "monthly" | "yearly") => {
    setEdits((p) => ({
      ...p,
      [key]: { amount, period: p[key]?.period ?? existingPeriod },
    }));
  };
  // Toggle the period; if no amount was being edited, seed it from the stored value.
  const setPeriod = (
    key: string,
    period: "monthly" | "yearly",
    fallbackAmount: string
  ) => {
    setEdits((p) => ({
      ...p,
      [key]: {
        amount: p[key]?.amount ?? fallbackAmount,
        period,
      },
    }));
  };

  const bulkSaveMut = useMutation({
    mutationFn: () => {
      const fares = Object.entries(edits)
        .map(([key, v]) => {
          const trimmed = v.amount.trim();
          if (trimmed === "") return null;
          const amount = Number(trimmed);
          if (!Number.isFinite(amount) || amount < 0) return null;
          const [fromStopId, toStopId] = key.split("::");
          return {
            fromStopId,
            toStopId,
            monthlyFare: amount,
            period: v.period,
          };
        })
        .filter(
          (x): x is {
            fromStopId: string;
            toStopId: string;
            monthlyFare: number;
            period: "monthly" | "yearly";
          } => !!x
        );
      if (fares.length === 0)
        return Promise.reject(new Error("No fares to save"));
      return transportApi.upsertFaresBulk(route.id, fares);
    },
    onSuccess: () => {
      toast.success("Fare matrix updated");
      setEdits({});
      queryClient.invalidateQueries({ queryKey: ["transport", "route", route.id] });
      onChange();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to save fares"),
  });

  const clearMut = useMutation({
    mutationFn: (fareId: string) => transportApi.deleteFare(route.id, fareId),
    onSuccess: () => {
      onChange();
    },
    onError: (e: any) => toast.error(e?.message || "Failed to clear fare"),
  });

  if (stops.length < 2) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4">
        <p className="text-sm text-gray-500">
          Add at least two stops to build a fare matrix.
        </p>
      </div>
    );
  }

  // Number of cells where the amount field has a non-empty value.
  const pendingCount = Object.values(edits).filter((v) => v.amount.trim() !== "")
    .length;

  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Fare Matrix</h3>
          <p className="text-[11px] text-gray-500">
            NPR amount + period for each pickup → drop pair. Toggle{" "}
            <span className="font-mono">M</span> / <span className="font-mono">Y</span>{" "}
            below the amount to charge per month or per year.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => bulkSaveMut.mutate()}
          disabled={pendingCount === 0 || bulkSaveMut.isPending}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          {bulkSaveMut.isPending && (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          )}
          Save {pendingCount > 0 ? `${pendingCount} cell${pendingCount > 1 ? "s" : ""}` : "fares"}
        </Button>
      </div>
      <div className="p-4 overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr>
              <th className="p-2 text-left text-gray-500 font-medium">
                Pickup ↓ / Drop →
              </th>
              {stops.map((toStop) => (
                <th
                  key={toStop.id}
                  className="p-2 text-left text-gray-500 font-medium min-w-[130px]"
                >
                  <span className="block">{toStop.location.name}</span>
                  <span className="block text-[10px] text-gray-400 font-normal">
                    #{toStop.sequence}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {stops.map((fromStop, rIdx) => (
              <tr key={fromStop.id} className="border-t border-gray-50">
                <td className="p-2 font-medium text-gray-800">
                  <span className="block">{fromStop.location.name}</span>
                  <span className="block text-[10px] text-gray-400 font-normal">
                    #{fromStop.sequence}
                  </span>
                </td>
                {stops.map((toStop, cIdx) => {
                  if (cIdx <= rIdx) {
                    return (
                      <td
                        key={toStop.id}
                        className="p-2 bg-gray-50/50 text-gray-300 text-center"
                      >
                        —
                      </td>
                    );
                  }
                  const key = fareKey(fromStop.id, toStop.id);
                  const existing = fareMap.get(key);
                  const edit = edits[key];
                  // Effective amount display: edited value > existing value > empty.
                  const amountDisplay =
                    edit?.amount !== undefined
                      ? edit.amount
                      : existing
                      ? String(existing.amount)
                      : "";
                  const periodDisplay: "monthly" | "yearly" =
                    edit?.period ?? existing?.period ?? "monthly";
                  return (
                    <td key={toStop.id} className="p-1 align-top">
                      <div className="flex items-start gap-1">
                        <div className="flex-1">
                          <Input
                            type="number"
                            min={0}
                            className="h-8 text-xs"
                            placeholder="0"
                            value={amountDisplay}
                            onChange={(e) =>
                              setAmount(
                                key,
                                e.target.value,
                                existing?.period ?? "monthly"
                              )
                            }
                          />
                          {/* Period toggle: tiny segmented control. */}
                          <div className="mt-1 flex rounded-md border border-gray-200 overflow-hidden text-[10px]">
                            <button
                              type="button"
                              onClick={() =>
                                setPeriod(key, "monthly", amountDisplay)
                              }
                              className={`flex-1 px-1.5 py-0.5 font-medium transition-colors ${
                                periodDisplay === "monthly"
                                  ? "bg-indigo-600 text-white"
                                  : "bg-white text-gray-500 hover:bg-gray-50"
                              }`}
                              title="Charge every month"
                            >
                              M
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setPeriod(key, "yearly", amountDisplay)
                              }
                              className={`flex-1 px-1.5 py-0.5 font-medium border-l border-gray-200 transition-colors ${
                                periodDisplay === "yearly"
                                  ? "bg-fuchsia-600 text-white"
                                  : "bg-white text-gray-500 hover:bg-gray-50"
                              }`}
                              title="Charge once a year"
                            >
                              Y
                            </button>
                          </div>
                        </div>
                        {existing && edit === undefined && (
                          <button
                            onClick={() => {
                              if (confirm("Clear this fare?")) {
                                clearMut.mutate(existing.id);
                              }
                            }}
                            className="text-gray-300 hover:text-red-500 p-0.5 mt-0.5"
                            title="Clear fare"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
