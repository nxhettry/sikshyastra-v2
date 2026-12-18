import { z } from "zod";

/**
 * Optimistic concurrency: every editable row has a `version`. The client sends the version it
 * loaded; the update matches on it and bumps it, so a stale edit changes nothing → 409.
 */
export const versionField = z.number().int().nonnegative();

export const versioned = z.object({ version: versionField });

export type Versioned = z.infer<typeof versioned>;
