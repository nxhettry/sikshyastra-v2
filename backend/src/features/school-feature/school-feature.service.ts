import {
  FEATURE_KEYS,
  FeatureKey,
  MANDATORY_FEATURES,
  featureCatalog,
  isFeatureKey,
} from "./feature.config";
import { schoolFeatureRepository } from "./school-feature.repo";

export type ServiceError = Error & {
  statusCode?: number;
  details?: unknown;
};

const createServiceError = (message: string, statusCode: number, details?: unknown): ServiceError => {
  const error = new Error(message) as ServiceError;
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

export interface FeatureState {
  featureKey: FeatureKey;
  label: string;
  description: string;
  enabled: boolean;
  mandatory: boolean;
}

class SchoolFeatureService {
  // Missing rows fall back to the catalog default, and mandatory features are
  // always forced on — this is what lets an older/un-migrated school keep
  // working, and what keeps a mandatory feature from ever being turned off
  // even if a stale disabled row exists.
  async getFeatureStates(schoolId: string): Promise<FeatureState[]> {
    const rows = await schoolFeatureRepository.findAllBySchoolId(schoolId);
    const overrides = new Map(rows.map((row) => [row.featureKey, row.enabled]));

    return FEATURE_KEYS.map((featureKey) => {
      const mandatory = MANDATORY_FEATURES.includes(featureKey);
      const enabled = mandatory
        ? true
        : (overrides.get(featureKey) ?? featureCatalog[featureKey].defaultEnabled);

      return {
        featureKey,
        label: featureCatalog[featureKey].label,
        description: featureCatalog[featureKey].description,
        enabled,
        mandatory,
      };
    });
  }

  async getEnabledFeatureKeys(schoolId: string): Promise<FeatureKey[]> {
    const states = await this.getFeatureStates(schoolId);
    return states.filter((state) => state.enabled).map((state) => state.featureKey);
  }

  async setFeatures(
    schoolId: string,
    updates: Array<{ featureKey: string; enabled: boolean }>,
    updatedBy?: string,
  ): Promise<FeatureState[]> {
    const invalid = updates.filter((update) => !isFeatureKey(update.featureKey));
    if (invalid.length > 0) {
      throw createServiceError(
        `Invalid feature keys: ${invalid.map((u) => u.featureKey).join(", ")}`,
        400,
      );
    }

    const sanitized = updates
      .filter((update) => !MANDATORY_FEATURES.includes(update.featureKey as FeatureKey))
      .map((update) => ({ featureKey: update.featureKey, enabled: update.enabled, updatedBy }));

    if (sanitized.length > 0) {
      await schoolFeatureRepository.upsertMany(schoolId, sanitized);
    }

    return this.getFeatureStates(schoolId);
  }

  // Called once, inside provisionSchool()'s tenant context, right after the
  // School row is created. `overrides` lets the create-school form pick a
  // plan up front instead of accepting every catalog default.
  async seedDefaults(schoolId: string, overrides?: Record<string, boolean>): Promise<void> {
    const rows = FEATURE_KEYS.map((featureKey) => ({
      featureKey,
      enabled: MANDATORY_FEATURES.includes(featureKey)
        ? true
        : (overrides?.[featureKey] ?? featureCatalog[featureKey].defaultEnabled),
    }));

    await schoolFeatureRepository.upsertMany(schoolId, rows);
  }
}

export { createServiceError };
export const schoolFeatureService = new SchoolFeatureService();
