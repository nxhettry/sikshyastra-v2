import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api";

const STALE_MS = 30_000;
const GC_MS = 5 * 60_000;
const MAX_RETRIES = 2;

/** Client errors (4xx) are answers, not outages: retry only network and server failures. */
const shouldRetry = (failures: number, err: unknown): boolean =>
  failures < MAX_RETRIES && !(err instanceof ApiError && err.status >= 400 && err.status < 500);

export const createQueryClient = (): QueryClient =>
  new QueryClient({
    defaultOptions: {
      queries: { staleTime: STALE_MS, gcTime: GC_MS, retry: shouldRetry, refetchOnWindowFocus: true },
      mutations: { retry: false },
    },
  });
