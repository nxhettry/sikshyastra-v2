"use client";

import { useMemo } from "react";
import { useAuth } from "./useAuth";
import type { FeatureKey } from "@/lib/features/config";
import { hasAnyFeature, hasFeature } from "@/lib/features/access";

interface UseFeaturesResult {
  isLoading: boolean;
  has: (feature: FeatureKey | string) => boolean;
  hasAny: (features: readonly (FeatureKey | string)[]) => boolean;
}

// Stable wrapper around AuthContext that exposes per-school feature-flag
// helpers. Mirrors usePermission.ts — same memoization, same shape.
export const useFeatures = (): UseFeaturesResult => {
  const { user, isLoading } = useAuth();

  return useMemo(
    () => ({
      isLoading,
      has: (feature) => hasFeature(user, feature),
      hasAny: (features) => hasAnyFeature(user, features),
    }),
    [user, isLoading]
  );
};
