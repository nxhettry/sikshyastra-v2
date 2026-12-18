"use client";

import { useQuery } from "@tanstack/react-query";
import { isJobFinished, type JobStatusView } from "@/lib/shared/jobs";
import { api } from "../api";
import { queryKeys } from "../query-keys";

const RUNNING_POLL_MS = 1_500;
const QUEUED_POLL_MS = 5_000;

/** A job's latest state, polled until it finishes: fast while running, slower while queued. */
export const useJobStatus = (jobId: string | null, initial?: JobStatusView) =>
  useQuery({
    queryKey: queryKeys.jobs.status(jobId),
    queryFn: ({ signal }) => api<{ job: JobStatusView }>("GET", `/api/jobs/${jobId}`, undefined, { signal }).then((r) => r.job),
    enabled: jobId !== null,
    initialData: initial?.id === jobId ? initial : undefined,
    staleTime: 0,
    refetchInterval: ({ state }) => {
      const status = state.data?.status;
      if (!status || isJobFinished(status)) return false;
      return status === "RUNNING" ? RUNNING_POLL_MS : QUEUED_POLL_MS;
    },
  });
