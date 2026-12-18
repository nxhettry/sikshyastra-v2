import { cacheLife } from "next/cache";

/** The copyright year, prerendered and refreshed daily. */
export async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
