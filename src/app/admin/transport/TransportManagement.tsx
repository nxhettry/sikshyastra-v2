"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Truck } from "lucide-react";

import { TransportOverview } from "./components/TransportOverview";
import { LocationsTab } from "./components/LocationsTab";
import { RoutesTab } from "./components/RoutesTab";
import { VehiclesTab } from "./components/VehiclesTab";
import { StaffTab } from "./components/StaffTab";
import { SubscriptionsTab } from "./components/SubscriptionsTab";

const TABS = [
  "overview",
  "locations",
  "routes",
  "vehicles",
  "staff",
  "subscriptions",
] as const;

type View = (typeof TABS)[number];

const DEFAULT_VIEW: View = "overview";

const isView = (v: string | null): v is View =>
  !!v && (TABS as readonly string[]).includes(v);

export function TransportManagement() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tabParam = searchParams?.get("tab") ?? null;
  const routeIdParam = searchParams?.get("routeId") ?? null;
  const initialView: View = isView(tabParam) ? tabParam : DEFAULT_VIEW;

  const [view, setView] = useState<View>(initialView);
  const [openRouteId, setOpenRouteId] = useState<string | null>(routeIdParam);

  useEffect(() => {
    if (isView(tabParam) && tabParam !== view) setView(tabParam);
    else if (!tabParam && view !== DEFAULT_VIEW) setView(DEFAULT_VIEW);
    setOpenRouteId(routeIdParam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabParam, routeIdParam]);

  const writeUrl = useCallback(
    (nextView: View, extra?: { routeId?: string | null }) => {
      const params = new URLSearchParams(searchParams?.toString() ?? "");
      if (nextView === DEFAULT_VIEW) params.delete("tab");
      else params.set("tab", nextView);
      if (extra?.routeId) params.set("routeId", extra.routeId);
      else params.delete("routeId");
      const qs = params.toString();
      router.replace(qs ? `?${qs}` : "?", { scroll: false });
    },
    [router, searchParams]
  );

  const handleTabChange = (v: string) => {
    if (!isView(v)) return;
    setView(v);
    setOpenRouteId(null);
    writeUrl(v);
  };

  const openRoute = (routeId: string) => {
    setView("routes");
    setOpenRouteId(routeId);
    writeUrl("routes", { routeId });
  };

  const closeRoute = () => {
    setOpenRouteId(null);
    writeUrl("routes");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Truck className="h-7 w-7 text-indigo-600" /> Transportation
          </h1>
          <p className="text-muted-foreground">
            Manage locations, routes, fare matrix, vehicles, drivers and student
            subscriptions
          </p>
        </div>
      </div>

      <Tabs value={view} onValueChange={handleTabChange} className="w-full">
        <TabsList className="h-auto w-full justify-start overflow-x-auto rounded-none border-b bg-transparent p-0">
          {[
            { value: "overview" as View, label: "Overview" },
            { value: "locations" as View, label: "Locations" },
            { value: "routes" as View, label: "Routes & Fares" },
            { value: "vehicles" as View, label: "Vehicles" },
            { value: "staff" as View, label: "Drivers & Staff" },
            { value: "subscriptions" as View, label: "Student Subscriptions" },
          ].map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="rounded-none border-x border-t border-b-0 px-4 py-2 data-[state=active]:bg-white"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {view === "overview" && (
          <TabsContent value="overview" className="mt-4">
            <TransportOverview onNavigate={(v) => handleTabChange(v)} />
          </TabsContent>
        )}
        {view === "locations" && (
          <TabsContent value="locations" className="mt-4">
            <LocationsTab />
          </TabsContent>
        )}
        {view === "routes" && (
          <TabsContent value="routes" className="mt-4">
            <RoutesTab
              openRouteId={openRouteId}
              onOpenRoute={openRoute}
              onCloseRoute={closeRoute}
            />
          </TabsContent>
        )}
        {view === "vehicles" && (
          <TabsContent value="vehicles" className="mt-4">
            <VehiclesTab />
          </TabsContent>
        )}
        {view === "staff" && (
          <TabsContent value="staff" className="mt-4">
            <StaffTab />
          </TabsContent>
        )}
        {view === "subscriptions" && (
          <TabsContent value="subscriptions" className="mt-4">
            <SubscriptionsTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
