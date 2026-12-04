export const MAINTENANCE_EVENT = "school-maintenance";
export function isMaintenanceError(error: unknown): boolean {
  return !!error && typeof error === "object" && "code" in error && error.code === "SCHOOL_MAINTENANCE";
}
export async function readSchoolStatus(slug?: string, signal?: AbortSignal) {
  const query = slug ? "?schoolSlug=" + encodeURIComponent(slug) : "";
  const response = await fetch("/api/auth/school-status" + query, {
    credentials: "include", cache: "no-store", signal: signal ?? AbortSignal.timeout(10000),
  });
  if (response.status === 401) return "unauthenticated" as const;
  if (!response.ok) throw new Error("Unable to check school status");
  const body = await response.json();
  if (typeof body.data?.isMaintenance !== "boolean") throw new Error("Invalid school status");
  return body.data.isMaintenance ? "maintenance" as const : "available" as const;
}
