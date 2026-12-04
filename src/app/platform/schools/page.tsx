"use client";

import { MaintenanceSwitch } from "./MaintenanceSwitch";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { CreateSchoolPayload, platformApi } from "../api";
import { FeatureChecklist } from "./FeatureChecklist";
import { FEATURE_KEYS, featureCatalog } from "@/lib/features/config";

const defaultFeaturesForm = (): Record<string, boolean> =>
  Object.fromEntries(FEATURE_KEYS.map((key) => [key, featureCatalog[key].defaultEnabled]));

export default function PlatformSchoolsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [form, setForm] = useState<CreateSchoolPayload>({
    slug: "",
    schoolName: "",
    principalFullname: "",
    principalUsername: "",
    principalPassword: "",
    principalEmail: "",
    principalPhone: "",
  });
  const [createFeatures, setCreateFeatures] = useState<Record<string, boolean>>(
    defaultFeaturesForm,
  );

  const { data: schools, isLoading } = useQuery({
    queryKey: ["platform", "schools", showArchived],
    queryFn: () => platformApi.listSchools(showArchived),
  });

  const updateField = (field: keyof CreateSchoolPayload) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const onCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      await platformApi.createSchool({ ...form, features: createFeatures });
      toast.success("School created");
      setIsDialogOpen(false);
      setForm({
        slug: "",
        schoolName: "",
        principalFullname: "",
        principalUsername: "",
        principalPassword: "",
        principalEmail: "",
        principalPhone: "",
      });
      setCreateFeatures(defaultFeaturesForm());
      queryClient.invalidateQueries({ queryKey: ["platform", "schools"] });
    } catch (error) {
      toast.error("Failed to create school", {
        description: error instanceof Error ? error.message : undefined,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    try {
      await platformApi.updateSchool(id, { isActive });
      queryClient.invalidateQueries({ queryKey: ["platform", "schools"] });
    } catch (error) {
      toast.error("Failed to update school");
    }
  };

  const onLogout = async () => {
    await platformApi.logout();
    router.push("/platform/login");
  };

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Schools</h1>
            <p className="text-sm text-gray-500">
              Every school provisioned on this deployment.
            </p>
          </div>
          <div className="flex gap-2">
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>Create School</Button>
              </DialogTrigger>
              <DialogContent className="max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create a new school</DialogTitle>
                </DialogHeader>
                <form onSubmit={onCreate} className="space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="slug">School code (slug)</Label>
                    <Input id="slug" value={form.slug} onChange={updateField("slug")} required />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="schoolNamePrefix">School name top line (small, optional)</Label>
                    <Input
                      id="schoolNamePrefix"
                      value={form.schoolNamePrefix ?? ""}
                      onChange={updateField("schoolNamePrefix")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="schoolName">School name (main line)</Label>
                    <Input
                      id="schoolName"
                      value={form.schoolName}
                      onChange={updateField("schoolName")}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="principalFullname">Principal name</Label>
                    <Input
                      id="principalFullname"
                      value={form.principalFullname}
                      onChange={updateField("principalFullname")}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="principalUsername">Principal username</Label>
                    <Input
                      id="principalUsername"
                      value={form.principalUsername}
                      onChange={updateField("principalUsername")}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="principalPassword">Principal password</Label>
                    <Input
                      id="principalPassword"
                      type="password"
                      value={form.principalPassword}
                      onChange={updateField("principalPassword")}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="principalPhone">Principal phone</Label>
                    <Input
                      id="principalPhone"
                      value={form.principalPhone}
                      onChange={updateField("principalPhone")}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="principalEmail">Principal email (optional)</Label>
                    <Input
                      id="principalEmail"
                      type="email"
                      value={form.principalEmail}
                      onChange={updateField("principalEmail")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>Plan — enabled modules</Label>
                    <FeatureChecklist
                      value={createFeatures}
                      onChange={(featureKey, enabled) =>
                        setCreateFeatures((prev) => ({ ...prev, [featureKey]: enabled }))
                      }
                    />
                  </div>
                  <Button type="submit" disabled={isSubmitting} className="w-full">
                    {isSubmitting ? "Creating..." : "Create school"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
            <Button variant="outline" onClick={onLogout}>
              Logout
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Switch id="show-archived" checked={showArchived} onCheckedChange={setShowArchived} />
          <Label htmlFor="show-archived" className="text-sm text-gray-500">
            Show archived schools
          </Label>
        </div>

        {isLoading && <p className="text-sm text-gray-500">Loading schools...</p>}

        <div className="space-y-3">
          {schools?.map((school) => (
            <Card key={school.id}>
              <CardHeader className="flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {school.schoolName}
                    <Badge variant={school.isActive ? "default" : "secondary"}>
                      {school.isActive ? "Active" : "Suspended"}
                    </Badge>
                    {school.isMaintenance && <Badge variant="outline">Maintenance</Badge>}
                    {school.archivedAt && <Badge variant="outline">Archived</Badge>}
                  </CardTitle>
                  <CardDescription>Code: {school.slug}</CardDescription>
                </div>
                <div className="flex items-center gap-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/platform/schools/${school.id}`)}
                  >
                    Manage
                  </Button>
                  <Label htmlFor={`active-${school.id}`} className="text-sm text-gray-500">
                    Active
                  </Label>
                  <Switch
                    id={`active-${school.id}`}
                    checked={school.isActive}
                    onCheckedChange={(checked) => toggleActive(school.id, checked)}
                  />
                </div>
              </CardHeader>
              <div className="px-6 pb-6"><MaintenanceSwitch school={school} /></div>
            </Card>
          ))}
          {schools?.length === 0 && (
            <p className="text-sm text-gray-500">No schools yet — create the first one above.</p>
          )}
        </div>
      </div>
    </div>
  );
}
