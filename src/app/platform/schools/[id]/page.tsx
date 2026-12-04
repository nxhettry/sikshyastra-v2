"use client";

import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSchoolDetail } from "./hooks";
import { OverviewTab } from "./OverviewTab";
import { StaffTab } from "./StaffTab";
import { FiscalYearsTab } from "./FiscalYearsTab";
import { CourseStructureTab } from "./CourseStructureTab";
import { FeaturesTab } from "./FeaturesTab";
import { DangerZoneTab } from "./DangerZoneTab";

export default function SchoolDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: school, isLoading } = useSchoolDetail(id);

  if (isLoading) {
    return <div className="min-h-screen bg-gray-50 px-6 py-10 text-sm text-gray-500">Loading...</div>;
  }

  if (!school) {
    return (
      <div className="min-h-screen bg-gray-50 px-6 py-10 space-y-4">
        <p className="text-sm text-gray-500">School not found.</p>
        <Button variant="outline" onClick={() => router.push("/platform/schools")}>
          Back to schools
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-6 py-10">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Button variant="link" className="px-0" onClick={() => router.push("/platform/schools")}>
              ← All schools
            </Button>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              {school.schoolName}
              <Badge variant={school.isActive ? "default" : "secondary"}>
                {school.isActive ? "Active" : "Suspended"}
              </Badge>
              {school.isMaintenance && <Badge variant="outline">Maintenance</Badge>}
              {school.archivedAt && <Badge variant="outline">Archived</Badge>}
            </h1>
            <p className="text-sm text-gray-500">Code: {school.slug}</p>
          </div>
        </div>

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="staff">Staff & Access</TabsTrigger>
            <TabsTrigger value="fiscal-years">Fiscal Years</TabsTrigger>
            <TabsTrigger value="courses">Course Structure</TabsTrigger>
            <TabsTrigger value="features">Feature Flags</TabsTrigger>
            <TabsTrigger value="danger">Danger Zone</TabsTrigger>
          </TabsList>
          <TabsContent value="overview">
            <OverviewTab school={school} />
          </TabsContent>
          <TabsContent value="staff">
            <StaffTab schoolId={id} />
          </TabsContent>
          <TabsContent value="fiscal-years">
            <FiscalYearsTab schoolId={id} />
          </TabsContent>
          <TabsContent value="courses">
            <CourseStructureTab schoolId={id} />
          </TabsContent>
          <TabsContent value="features">
            <FeaturesTab schoolId={id} />
          </TabsContent>
          <TabsContent value="danger">
            <DangerZoneTab school={school} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
