"use client";
import { studentRecordsApi } from "@/service/student-records/api";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Plus,
  Loader2,
  Users,
  X,
  Receipt,
  AlertCircle,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualDateInput } from "@/components/DualDateInput";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { transportApi, type SubscriptionStatus } from "@/service/transport/api";
import { accountingApi } from "@/service/accounting/api";

const STATUS_TONES: Record<SubscriptionStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paused: "bg-amber-50 text-amber-700 border-amber-200",
  cancelled: "bg-gray-100 text-gray-500 border-gray-200",
};

function useDebounce<T>(value: T, delay = 300): T {
  const [d, setD] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return d;
}

export function SubscriptionsTab() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [showBill, setShowBill] = useState(false);
  const [statusFilter, setStatusFilter] = useState<SubscriptionStatus | "all">(
    "active",
  );
  const [routeFilter, setRouteFilter] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["transport", "subscriptions", statusFilter, routeFilter],
    queryFn: () =>
      transportApi.listSubscriptions({
        status: statusFilter === "all" ? undefined : statusFilter,
        routeId: routeFilter || undefined,
      }),
    staleTime: 30_000,
  });
  const subs = data?.subscriptions ?? [];

  const { data: routesData } = useQuery({
    queryKey: ["transport", "routes"],
    queryFn: () => transportApi.listRoutes({ isActive: true }),
    staleTime: 60_000,
  });
  const routes = routesData?.routes ?? [];

  const cancelMut = useMutation({
    mutationFn: (id: string) => transportApi.cancelSubscription(id),
    onSuccess: () => {
      toast.success("Subscription cancelled");
      queryClient.invalidateQueries({
        queryKey: ["transport", "subscriptions"],
      });
    },
    onError: (e: any) => toast.error(e?.message || "Failed to cancel"),
  });

  return (
    <div className="space-y-5">
      <div className="bg-white border border-gray-100 rounded-xl shadow-sm">
        <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" /> Student Subscriptions
          </h3>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowBill(true)}
              className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            >
              <Receipt className="w-4 h-4 mr-1.5" /> Bill monthly fees
            </Button>
            <Button
              size="sm"
              onClick={() => setShowForm((p) => !p)}
              className="bg-indigo-600 hover:bg-indigo-700"
            >
              <Plus className="w-4 h-4 mr-1.5" /> Subscribe student
            </Button>
          </div>
        </div>

        {showForm && (
          <SubscribeForm
            routes={routes}
            onClose={() => setShowForm(false)}
            onCreated={() => {
              setShowForm(false);
              queryClient.invalidateQueries({
                queryKey: ["transport", "subscriptions"],
              });
            }}
          />
        )}

        <div className="px-4 py-2 border-b border-gray-100 flex gap-2 text-xs">
          <Select
            value={statusFilter}
            onValueChange={(v) =>
              setStatusFilter(v as SubscriptionStatus | "all")
            }
          >
            <SelectTrigger className="w-36 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={routeFilter || "__all"}
            onValueChange={(v) => setRouteFilter(v === "__all" ? "" : v)}
          >
            <SelectTrigger className="w-56 h-8 text-xs">
              <SelectValue placeholder="All routes" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all">All routes</SelectItem>
              {routes.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-gray-500 ml-auto self-center">
            {subs.length} subscription{subs.length !== 1 ? "s" : ""}
          </span>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-400">
            <Loader2 className="w-5 h-5 animate-spin inline mr-2" /> Loading...
          </div>
        ) : subs.length === 0 ? (
          <div className="p-10 text-center text-gray-400">
            <Users className="w-8 h-8 opacity-30 mx-auto mb-2" />
            <p className="text-sm">
              No subscriptions match the filters. Subscribe a student to start.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Student
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Route
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Pickup / Drop
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right">
                  Monthly
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">
                  Status
                </th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500"></th>
              </tr>
            </thead>
            <tbody>
              {subs.map((sub) => (
                <tr key={sub.id} className="border-t border-gray-50">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-gray-900 text-sm">
                      {sub.student?.fullname ?? "—"}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {sub.student?.phone}
                    </p>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">
                    {sub.route?.name ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">
                    {sub.pickupStop?.location?.name} →{" "}
                    {sub.dropStop?.location?.name}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs">
                    Rs {Math.round(sub.monthlyFare).toLocaleString("en-IN")}
                    <span
                      className={`ml-1 text-[10px] font-sans px-1 py-0 rounded ${
                        sub.period === "yearly"
                          ? "bg-fuchsia-50 text-fuchsia-700"
                          : "bg-indigo-50 text-indigo-700"
                      }`}
                      title={
                        sub.period === "yearly"
                          ? "Charged once per year"
                          : "Charged every month"
                      }
                    >
                      /{sub.period === "yearly" ? "yr" : "mo"}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border ${
                        STATUS_TONES[sub.status]
                      }`}
                    >
                      {sub.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {sub.status !== "cancelled" && (
                      <button
                        onClick={() => {
                          if (
                            confirm(
                              `Cancel transport subscription for ${sub.student?.fullname}?`,
                            )
                          ) {
                            cancelMut.mutate(sub.id);
                          }
                        }}
                        className="text-xs text-gray-500 hover:text-red-600"
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showBill && (
        <BillMonthlyDialog
          routes={routes}
          onClose={() => setShowBill(false)}
          onDone={() => {
            setShowBill(false);
            queryClient.invalidateQueries({
              queryKey: ["accounting"],
            });
          }}
        />
      )}
    </div>
  );
}

function SubscribeForm({
  routes,
  onClose,
  onCreated,
}: {
  routes: Array<{ id: string; name: string }>;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [studentQuery, setStudentQuery] = useState("");
  const [studentId, setStudentId] = useState("");
  const [routeId, setRouteId] = useState("");
  const [pickupStopId, setPickupStopId] = useState("");
  const [dropStopId, setDropStopId] = useState("");
  const [overrideFare, setOverrideFare] = useState("");
  const debouncedQ = useDebounce(studentQuery, 350);

  // Keep the non-financial picker in class/roll order.
  const { data: candidatesData, isLoading: studentsLoading } = useQuery({
    queryKey: ["transport", "subscribe", "candidates", debouncedQ, "classRoll"],
    queryFn: () =>
      studentRecordsApi.getAll({ search: debouncedQ || undefined, sortBy: "classRoll", limit: 100 }).then(r => r.items.map(s => ({ ...s, _id: s.id }))),
    enabled: debouncedQ.length >= 2,
    staleTime: 30_000,
  });
  const candidates = candidatesData ?? [];

  const { data: routeData } = useQuery({
    queryKey: ["transport", "route", routeId],
    queryFn: () => transportApi.getRoute(routeId),
    enabled: !!routeId,
    staleTime: 30_000,
  });
  const route = routeData;
  const stops = useMemo(
    () => [...(route?.stops ?? [])].sort((a, b) => a.sequence - b.sequence),
    [route],
  );

  const fareLookup = useMemo(() => {
    if (!route) return null;
    return route.fares.find(
      (f) => f.fromStopId === pickupStopId && f.toStopId === dropStopId,
    );
  }, [route, pickupStopId, dropStopId]);

  const createMut = useMutation({
    mutationFn: () =>
      transportApi.createSubscription({
        studentUserId: studentId,
        routeId,
        pickupStopId,
        dropStopId,
        monthlyFare: overrideFare ? Number(overrideFare) : undefined,
      }),
    onSuccess: () => {
      toast.success("Student subscribed");
      onCreated();
    },
    onError: (e: any) =>
      toast.error(e?.message || "Failed to create subscription"),
  });

  const valid =
    studentId &&
    routeId &&
    pickupStopId &&
    dropStopId &&
    pickupStopId !== dropStopId &&
    (overrideFare ? Number(overrideFare) >= 0 : !!fareLookup);

  return (
    <div className="p-4 border-b border-gray-100 bg-gray-50/50 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-700">
          New transport subscription
        </p>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 space-y-1">
          <Label className="text-xs">Student *</Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              className="pl-8"
              placeholder="Search by name, phone, or username..."
              value={studentQuery}
              onChange={(e) => {
                setStudentQuery(e.target.value);
                setStudentId("");
              }}
            />
          </div>
          {studentId ? (
            <div className="mt-1.5 p-2 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              {candidates.find((c) => c._id === studentId)?.fullname ??
                "Selected"}
              <button
                onClick={() => {
                  setStudentId("");
                  setStudentQuery("");
                }}
                className="ml-2 text-emerald-700 underline"
              >
                change
              </button>
            </div>
          ) : debouncedQ.length >= 2 ? (
            <div className="mt-1.5 max-h-40 overflow-y-auto border border-gray-200 rounded-md bg-white">
              {studentsLoading ? (
                <div className="p-2 text-xs text-gray-400">Searching...</div>
              ) : candidates.length === 0 ? (
                <div className="p-2 text-xs text-gray-400">No matches</div>
              ) : (
                candidates.slice(0, 10).map((c) => (
                  <button
                    key={c._id}
                    onClick={() => {
                      setStudentId(c._id);
                      setStudentQuery(c.fullname);
                    }}
                    className="block w-full text-left px-2 py-1.5 hover:bg-indigo-50 text-xs"
                  >
                    <p className="font-medium text-gray-900">{c.fullname}</p>
                    <p className="text-gray-400">
                      {c.phone} · @{c.username}
                    </p>
                  </button>
                ))
              )}
            </div>
          ) : (
            <p className="text-[11px] text-gray-400 mt-1">
              Type 2+ characters to search.
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Route *</Label>
          <Select
            value={routeId}
            onValueChange={(v) => {
              setRouteId(v);
              setPickupStopId("");
              setDropStopId("");
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="Pick a route" />
            </SelectTrigger>
            <SelectContent>
              {routes.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Pickup stop *</Label>
          <Select
            value={pickupStopId}
            onValueChange={setPickupStopId}
            disabled={!routeId}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={routeId ? "Pick" : "Pick a route first"}
              />
            </SelectTrigger>
            <SelectContent>
              {stops.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  #{s.sequence} · {s.location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Drop stop *</Label>
          <Select
            value={dropStopId}
            onValueChange={setDropStopId}
            disabled={!routeId}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={routeId ? "Pick" : "Pick a route first"}
              />
            </SelectTrigger>
            <SelectContent>
              {stops.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  #{s.sequence} · {s.location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">
            Fare (NPR)
            {fareLookup && (
              <span className="ml-1 text-[10px] text-gray-500 font-normal">
                — paid per{" "}
                <span
                  className={
                    fareLookup.period === "yearly"
                      ? "text-fuchsia-700 font-medium"
                      : "text-indigo-700 font-medium"
                  }
                >
                  {fareLookup.period === "yearly" ? "year" : "month"}
                </span>
              </span>
            )}
          </Label>
          <Input
            type="number"
            min={0}
            placeholder={
              fareLookup
                ? `Matrix: ${fareLookup.monthlyFare} / ${
                    fareLookup.period === "yearly" ? "yr" : "mo"
                  }`
                : "Auto from matrix"
            }
            value={overrideFare}
            onChange={(e) => setOverrideFare(e.target.value)}
          />
          {!fareLookup && pickupStopId && dropStopId && (
            <p className="text-[11px] text-amber-700 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> No fare set for these stops —
              enter one manually or fill the fare matrix.
            </p>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={!valid || createMut.isPending}
          onClick={() => createMut.mutate()}
          className="bg-indigo-600 hover:bg-indigo-700"
        >
          {createMut.isPending && (
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
          )}
          Subscribe
        </Button>
      </div>
    </div>
  );
}

function BillMonthlyDialog({
  routes,
  onClose,
  onDone,
}: {
  routes: Array<{ id: string; name: string }>;
  onClose: () => void;
  onDone: () => void;
}) {
  const [routeId, setRouteId] = useState("");
  const [monthLabel, setMonthLabel] = useState(
    new Date().toLocaleString("en-US", { month: "long", year: "numeric" }),
  );
  const [chargeDate, setChargeDate] = useState("");
  const [result, setResult] = useState<{
    batchReference: string;
    monthLabel: string;
    billed: number;
    totalAmount: number;
    skipped: Array<{ studentUserId: string; reason: string }>;
  } | null>(null);

  const billMut = useMutation({
    mutationFn: () =>
      transportApi.billSubscriptions({
        routeId: routeId || undefined,
        monthLabel,
        chargeDate: chargeDate || undefined,
      }),
    onSuccess: (resp) => {
      const r = resp;
      if (r) {
        setResult(r);
        toast.success(`Billed ${r.billed} students · Rs ${r.totalAmount}`);
      }
    },
    onError: (e: any) =>
      toast.error(e?.message || "Failed to bill subscriptions"),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-800 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" /> Bill monthly
            transport fees
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {!result ? (
          <>
            <p className="text-xs text-gray-500">
              Posts the monthly fare of every active subscription as a charge on
              the student's ledger plus a balanced GL voucher (DR Student
              Receivable / CR Transport Fees Income).
            </p>

            <div className="space-y-2">
              <div className="space-y-1">
                <Label className="text-xs">Scope (optional)</Label>
                <Select
                  value={routeId || "__all"}
                  onValueChange={(v) => setRouteId(v === "__all" ? "" : v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all">
                      All active subscriptions
                    </SelectItem>
                    {routes.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        Only route: {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Month label</Label>
                  <Input
                    value={monthLabel}
                    onChange={(e) => setMonthLabel(e.target.value)}
                    placeholder="May 2026"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Charge date</Label>
                  <DualDateInput
                    value={chargeDate}
                    onChange={setChargeDate}
                    allowClear={false}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button
                disabled={billMut.isPending}
                onClick={() => billMut.mutate()}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {billMut.isPending && (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                )}
                Post charges
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
              <p className="font-semibold text-emerald-900">
                Billed {result.billed} student{result.billed !== 1 ? "s" : ""} ·
                Rs {Math.round(result.totalAmount).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-emerald-800 mt-0.5">
                Batch reference:{" "}
                <span className="font-mono">{result.batchReference}</span> ·{" "}
                {result.monthLabel}
              </p>
            </div>
            {result.skipped.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                <p className="font-semibold text-amber-900 text-xs flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Skipped {result.skipped.length} subscription
                  {result.skipped.length !== 1 ? "s" : ""}
                </p>
                <ul className="text-[11px] text-amber-900 mt-1 space-y-0.5 max-h-32 overflow-y-auto">
                  {result.skipped.map((s, i) => (
                    <li key={i}>· {s.reason}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex justify-end">
              <Button onClick={onDone}>Done</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
