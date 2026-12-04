"use client";

import { MaintenanceSwitch } from "../MaintenanceSwitch";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { SchoolDetail, UpdateSchoolPayload } from "../../api";
import { useUpdateSchoolDetail } from "./hooks";

const PROFILE_FIELDS: Array<{ key: keyof UpdateSchoolPayload; label: string; type?: string }> = [
  { key: "slug", label: "School code (slug)" },
  { key: "schoolNamePrefix", label: "School name top line (small, optional)" },
  { key: "schoolName", label: "School name (main line)" },
  { key: "address", label: "Address" },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email", type: "email" },
  { key: "pan", label: "PAN" },
  { key: "registrationNo", label: "Registration No." },
  { key: "logoUrl", label: "Logo URL" },
  { key: "receiptPrefix", label: "Receipt prefix" },
];

export function OverviewTab({ school }: { school: SchoolDetail }) {
  const [form, setForm] = useState<UpdateSchoolPayload>({});
  const updateMutation = useUpdateSchoolDetail(school.id);

  useEffect(() => {
    setForm({
      slug: school.slug,
      schoolNamePrefix: school.schoolNamePrefix ?? "",
      schoolName: school.schoolName,
      address: school.address,
      phone: school.phone,
      email: school.email,
      pan: school.pan,
      registrationNo: school.registrationNo,
      logoUrl: school.logoUrl,
      receiptPrefix: school.receiptPrefix,
      receiptFooter: school.receiptFooter,
    });
  }, [school]);

  const updateField = (key: keyof UpdateSchoolPayload) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const onSave = async () => {
    try {
      await updateMutation.mutateAsync(form);
      toast.success("School profile updated");
    } catch (error) {
      toast.error("Failed to update school", {
        description: error instanceof Error ? error.message : undefined,
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card className="p-5"><MaintenanceSwitch school={school} /></Card>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-gray-500">Staff & students</p>
          <p className="text-2xl font-bold">{school._count.users}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-500">Students</p>
          <p className="text-2xl font-bold">{school._count.studentProfiles}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-500">Classes</p>
          <p className="text-2xl font-bold">{school._count.classes}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-gray-500">Current fiscal year</p>
          <p className="text-lg font-semibold">
            {school.currentFiscalYear ? school.currentFiscalYear.title : "None set"}
          </p>
        </Card>
      </div>

      <Card className="p-5 space-y-4">
        <h3 className="font-semibold">Profile</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PROFILE_FIELDS.map(({ key, label, type }) => (
            <div key={key} className="space-y-1">
              <Label htmlFor={key}>{label}</Label>
              <Input
                id={key}
                type={type}
                value={(form[key] as string) ?? ""}
                onChange={updateField(key)}
              />
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <Label htmlFor="receiptFooter">Receipt footer</Label>
          <Textarea
            id="receiptFooter"
            value={form.receiptFooter ?? ""}
            onChange={updateField("receiptFooter")}
            rows={2}
          />
        </div>
        <Button onClick={onSave} disabled={updateMutation.isPending}>
          {updateMutation.isPending ? "Saving..." : "Save changes"}
        </Button>
      </Card>
    </div>
  );
}
