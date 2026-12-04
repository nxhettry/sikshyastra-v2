"use client";

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { platformApi } from "../../api";
import { FeatureChecklist } from "../FeatureChecklist";

export function FeaturesTab({ schoolId }: { schoolId: string }) {
  const queryClient = useQueryClient();
  const { data: features, isLoading } = useQuery({
    queryKey: ["platform", "school", schoolId, "features"],
    queryFn: () => platformApi.getSchoolFeatures(schoolId),
  });
  const [draft, setDraft] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setDraft({});
  }, [schoolId]);

  const value: Record<string, boolean> = features
    ? Object.fromEntries(features.map((f) => [f.featureKey, draft[f.featureKey] ?? f.enabled]))
    : {};

  const onSave = async () => {
    if (!features) return;
    setIsSaving(true);
    try {
      const updates = features.map((feature) => ({
        featureKey: feature.featureKey,
        enabled: feature.mandatory ? true : (draft[feature.featureKey] ?? feature.enabled),
      }));
      await platformApi.updateSchoolFeatures(schoolId, updates);
      toast.success("Features updated");
      queryClient.invalidateQueries({ queryKey: ["platform", "school", schoolId, "features"] });
      setDraft({});
    } catch (error) {
      toast.error("Failed to update features", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <p className="text-sm text-gray-500">Loading features...</p>;
  if (!features) return null;

  return (
    <div className="space-y-3">
      <FeatureChecklist
        value={value}
        onChange={(featureKey, enabled) => setDraft((prev) => ({ ...prev, [featureKey]: enabled }))}
      />
      <Button onClick={onSave} disabled={isSaving}>
        {isSaving ? "Saving..." : "Save changes"}
      </Button>
    </div>
  );
}
