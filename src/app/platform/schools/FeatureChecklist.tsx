"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { FEATURE_KEYS, MANDATORY_FEATURES, featureCatalog } from "@/lib/features/config";

interface FeatureChecklistProps {
  value: Record<string, boolean>;
  onChange: (featureKey: string, enabled: boolean) => void;
}

// Shared plan checklist — used both when picking a plan at school creation
// and when a platform admin edits an existing school's enabled modules.
export function FeatureChecklist({ value, onChange }: FeatureChecklistProps) {
  return (
    <div className="space-y-2 rounded-md border p-3">
      {FEATURE_KEYS.map((featureKey) => {
        const feature = featureCatalog[featureKey];
        const mandatory = MANDATORY_FEATURES.includes(featureKey);
        const checked = mandatory ? true : (value[featureKey] ?? feature.defaultEnabled);

        return (
          <div key={featureKey} className="flex items-start gap-2">
            <Checkbox
              id={`feature-${featureKey}`}
              checked={checked}
              disabled={mandatory}
              onCheckedChange={(next) => onChange(featureKey, next === true)}
            />
            <div className="grid gap-0.5 leading-none">
              <Label htmlFor={`feature-${featureKey}`} className="text-sm font-medium">
                {feature.label}
                {mandatory && <span className="ml-1 text-xs text-gray-400">(always on)</span>}
              </Label>
              <p className="text-xs text-gray-500">{feature.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
