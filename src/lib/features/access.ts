import type { FeatureKey } from "./config";

export interface FeatureUserShape {
  features?: string[] | null;
}

const toSet = (features?: string[] | null) => new Set(features ?? []);

export const hasFeature = (
  user: FeatureUserShape | null | undefined,
  feature: FeatureKey | string
): boolean => {
  if (!user) return false;
  return toSet(user.features).has(feature);
};

export const hasAnyFeature = (
  user: FeatureUserShape | null | undefined,
  required: readonly (FeatureKey | string)[]
): boolean => {
  if (!user) return false;
  if (required.length === 0) return true;
  const granted = toSet(user.features);
  return required.some((feature) => granted.has(feature));
};
