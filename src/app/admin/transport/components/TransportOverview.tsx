"use client";

import { useQuery } from "@tanstack/react-query";
import {
  MapPin,
  Route,
  Bus,
  Users,
  UserPlus,
  Wallet,
  ArrowRight,
} from "lucide-react";
import { transportApi } from "@/service/transport/api";

function KpiCard({
  label,
  value,
  icon: Icon,
  color,
  sub,
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  color: "blue" | "emerald" | "amber" | "violet" | "indigo";
  sub?: string;
}) {
  const tones: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
    indigo: "bg-indigo-50 text-indigo-700",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-start gap-3">
      <div
        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${tones[color]}`}
      >
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500 font-medium truncate">{label}</p>
        <p className="text-xl font-bold text-gray-900 leading-tight mt-0.5 truncate">
          {value}
        </p>
        {sub && <p className="text-[11px] text-gray-400 mt-0.5 truncate">{sub}</p>}
      </div>
    </div>
  );
}

export function TransportOverview({
  onNavigate,
}: {
  onNavigate: (tab: string) => void;
}) {
  const { data: locsData } = useQuery({
    queryKey: ["transport", "locations"],
    queryFn: () => transportApi.listLocations(),
    staleTime: 60_000,
  });
  const { data: routesData } = useQuery({
    queryKey: ["transport", "routes"],
    queryFn: () => transportApi.listRoutes(),
    staleTime: 60_000,
  });
  const { data: vehiclesData } = useQuery({
    queryKey: ["transport", "vehicles"],
    queryFn: () => transportApi.listVehicles(),
    staleTime: 60_000,
  });
  const { data: staffData } = useQuery({
    queryKey: ["transport", "staff"],
    queryFn: () => transportApi.listStaff(),
    staleTime: 60_000,
  });
  const { data: subsData } = useQuery({
    queryKey: ["transport", "subscriptions", "active"],
    queryFn: () => transportApi.listSubscriptions({ status: "active" }),
    staleTime: 60_000,
  });

  const locations = locsData?.locations ?? [];
  const routes = routesData?.routes ?? [];
  const vehicles = vehiclesData?.vehicles ?? [];
  const staff = staffData?.staff ?? [];
  const subscriptions = subsData?.subscriptions ?? [];

  const activeVehicles = vehicles.filter((v) => v.isActive).length;
  const drivers = staff.filter((s) => s.role === "driver" && s.isActive).length;
  const monthlyRevenue = subscriptions.reduce(
    (s, sub) => s + (sub.monthlyFare || 0),
    0
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <KpiCard
          label="Locations"
          value={locations.length}
          icon={MapPin}
          color="indigo"
        />
        <KpiCard
          label="Active Routes"
          value={routes.filter((r) => r.isActive).length}
          icon={Route}
          color="blue"
          sub={`${routes.length} total`}
        />
        <KpiCard
          label="Vehicles"
          value={activeVehicles}
          icon={Bus}
          color="emerald"
          sub={`${vehicles.length} total`}
        />
        <KpiCard
          label="Drivers"
          value={drivers}
          icon={Users}
          color="amber"
          sub={`${staff.length} staff`}
        />
        <KpiCard
          label="Monthly Revenue"
          value={`Rs ${Math.round(monthlyRevenue).toLocaleString("en-IN")}`}
          icon={Wallet}
          color="violet"
          sub={`${subscriptions.length} subs`}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <QuickAction
          label="Add Location"
          icon={MapPin}
          onClick={() => onNavigate("locations")}
        />
        <QuickAction
          label="Build a Route"
          icon={Route}
          onClick={() => onNavigate("routes")}
        />
        <QuickAction
          label="Subscribe Student"
          icon={UserPlus}
          onClick={() => onNavigate("subscriptions")}
        />
      </div>

      <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <p className="text-sm font-semibold text-gray-800">Active Routes</p>
          <button
            onClick={() => onNavigate("routes")}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            Manage routes <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        {routes.length === 0 ? (
          <div className="flex flex-col items-center py-10 text-gray-400 gap-1">
            <Route className="w-6 h-6 opacity-30" />
            <p className="text-sm">No routes yet. Start by adding locations and a route.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-4 py-2 text-xs font-medium text-gray-500">Route</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500">From → To</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right">Stops</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right">Vehicles</th>
                <th className="px-4 py-2 text-xs font-medium text-gray-500 text-right">Students</th>
              </tr>
            </thead>
            <tbody>
              {routes.slice(0, 8).map((r) => (
                <tr key={r.id} className="border-t border-gray-50 hover:bg-gray-50/60">
                  <td className="px-4 py-2.5">
                    <p className="font-medium text-gray-900 text-sm">{r.name}</p>
                    {r.code ? (
                      <p className="text-[11px] text-gray-400 font-mono">{r.code}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-600">
                    {r.startLocation.name} → {r.endLocation.name}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-right text-gray-700">
                    {r._count.stops}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-right text-gray-700">
                    {r._count.vehicles}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-right text-gray-700">
                    {r._count.subscriptions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function QuickAction({
  label,
  icon: Icon,
  onClick,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-4 rounded-xl border bg-white shadow-sm hover:shadow-md transition-all"
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center bg-indigo-50 text-indigo-600">
        <Icon className="w-5 h-5" />
      </div>
      <span className="text-xs font-medium text-gray-700">{label}</span>
    </button>
  );
}
