/** Every TanStack Query key in one place, so invalidation always matches the query it targets. */
export const queryKeys = {
  jobs: {
    all: ["jobs"] as const,
    status: (id: string | null) => ["jobs", "status", id] as const,
  },
};
