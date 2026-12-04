"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  GraduationCap,
  Heart,
  Loader2,
  MapPin,
  Phone,
  User,
  Users,
} from "lucide-react";
import { studentRecordsApi, type StudentRecordDetail } from "@/service/student-records/api";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StudentExamTab } from "./StudentExamTab";

interface Props {
  studentId: string | null;
  onClose: () => void;
}

export function StudentDetailDrawer({ studentId, onClose }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ["student-record-detail", studentId],
    queryFn: () => studentRecordsApi.getById(studentId!),
    enabled: Boolean(studentId),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  return (
    <Sheet open={Boolean(studentId)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[600px] p-0 flex flex-col"
      >
        <SheetHeader className="px-6 pt-6 pb-4 border-b">
          <SheetTitle className="text-lg">
            {data?.student.fullname ?? "Student Details"}
          </SheetTitle>
          <SheetDescription className="text-xs text-slate-400">
            {data?.student.username}
          </SheetDescription>
        </SheetHeader>

        {isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          </div>
        ) : data ? (
          <Tabs defaultValue="profile" className="flex flex-col flex-1 overflow-hidden">
            <TabsList className="mx-6 mt-4 mb-0 w-auto self-start rounded-lg bg-slate-100">
              <TabsTrigger value="profile" className="text-xs px-4">Profile</TabsTrigger>
              <TabsTrigger value="examinations" className="text-xs px-4">Examinations</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="flex-1 overflow-hidden mt-0 data-[state=active]:flex data-[state=active]:flex-col">
              <ScrollArea className="flex-1">
                <div className="px-6 py-5 space-y-6">
                  <DetailContent data={data} />
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="examinations" className="flex-1 overflow-hidden mt-0 data-[state=active]:flex data-[state=active]:flex-col">
              <ScrollArea className="flex-1">
                <div className="px-6 py-5">
                  <StudentExamTab
                    studentId={data.student.id}
                    studentName={data.student.fullname}
                    studentProfile={data.profile}
                  />
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function DetailContent({ data }: { data: StudentRecordDetail }) {
  const { student, profile, guardians } = data;

  const statusColor: Record<string, string> = {
    pending_admission: "bg-amber-50 text-amber-700",
    active: "bg-emerald-50 text-emerald-700",
    inactive: "bg-slate-100 text-slate-500",
    graduated: "bg-blue-50 text-blue-700",
    transferred: "bg-violet-50 text-violet-700",
    withdrawn: "bg-rose-50 text-rose-700",
  };

  const statusLabel = profile?.status?.replace(/_/g, " ") ?? "—";
  const statusClass = statusColor[profile?.status ?? ""] ?? "bg-slate-100 text-slate-500";

  return (
    <>
      <div className="flex items-center gap-2">
        <Badge className={statusClass}>{statusLabel}</Badge>
        {profile?.completion !== undefined && (
          <span className="text-xs text-slate-400">{profile.completion}% profile complete</span>
        )}
      </div>

      <Section icon={<Phone className="h-4 w-4" />} title="Contact">
        <Row label="Phone" value={student.phone} />
        <Row label="Email" value={student.email} />
        <Row label="Address" value={student.address} />
      </Section>

      {profile && (
        <Section icon={<GraduationCap className="h-4 w-4" />} title="Academic">
          <Row label="Class" value={profile.section?.name ?? profile.class?.name} />
          <Row label="Academic Year" value={profile.academicYear} />
          <Row label="Batch" value={profile.batch?.name} />
          <Row label="Admission No." value={profile.admissionNumber} />
          <Row label="Roll No." value={profile.rollNumber} />
          <Row
            label="Admission Date"
            value={profile.admissionDate ? profile.admissionDate.slice(0, 10) : undefined}
          />
        </Section>
      )}

      {profile && (
        <Section icon={<User className="h-4 w-4" />} title="Personal">
          <Row
            label="Date of Birth"
            value={profile.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : undefined}
          />
          <Row label="Gender" value={profile.gender} />
          <Row label="Blood Group" value={profile.bloodGroup} />
          <Row label="Nationality" value={profile.nationality} />
          <Row label="Religion" value={profile.religion} />
          <Row label="Caste / Ethnicity" value={profile.casteEthnicity} />
          <Row label="Mother Tongue" value={profile.motherTongue} />
          <Row label="Previous School" value={profile.previousSchool} />
          <Row label="Identification No." value={profile.identificationNumber} />
        </Section>
      )}

      {profile && (profile.province || profile.district || profile.municipality) && (
        <Section icon={<MapPin className="h-4 w-4" />} title="Location">
          <Row label="Province" value={profile.province} />
          <Row label="District" value={profile.district} />
          <Row label="Municipality" value={profile.municipality} />
          {profile.wardNumber !== undefined && (
            <Row label="Ward No." value={String(profile.wardNumber)} />
          )}
          <Row label="House" value={profile.house} />
        </Section>
      )}

      {profile?.emergencyContactName && (
        <Section icon={<Heart className="h-4 w-4" />} title="Emergency Contact">
          <Row label="Name" value={profile.emergencyContactName} />
          <Row label="Phone" value={profile.emergencyContactPhone} />
          <Row label="Relation" value={profile.emergencyContactRelation} />
        </Section>
      )}

      {profile && (profile.medicalNotes || profile.allergies?.length || profile.medications?.length) && (
        <Section icon={<Calendar className="h-4 w-4" />} title="Medical">
          <Row label="Notes" value={profile.medicalNotes} />
          {profile.allergies?.length ? (
            <Row label="Allergies" value={profile.allergies.join(", ")} />
          ) : null}
          {profile.medications?.length ? (
            <Row label="Medications" value={profile.medications.join(", ")} />
          ) : null}
        </Section>
      )}

      {guardians.length > 0 && (
        <Section icon={<Users className="h-4 w-4" />} title="Guardians">
          {guardians.map((g) => (
            <div key={g.id} className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 space-y-1">
              <div className="flex items-center justify-between">
                <p className="font-medium text-slate-900 text-sm">{g.fullName}</p>
                <div className="flex gap-1.5">
                  {g.isPrimary && (
                    <Badge className="bg-violet-50 text-violet-700 text-[10px] px-1.5 py-0">Primary</Badge>
                  )}
                  {g.isEmergencyContact && (
                    <Badge className="bg-rose-50 text-rose-600 text-[10px] px-1.5 py-0">Emergency</Badge>
                  )}
                </div>
              </div>
              <p className="text-xs text-slate-500 capitalize">{g.relationship}</p>
              <p className="text-xs text-slate-600">{g.phone}</p>
              {g.email && <p className="text-xs text-slate-400">{g.email}</p>}
              {g.occupation && <p className="text-xs text-slate-400">{g.occupation}</p>}
            </div>
          ))}
        </Section>
      )}
    </>
  );
}

function Section({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-slate-700">
        {icon}
        <span className="text-sm font-semibold">{title}</span>
      </div>
      <Separator />
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between text-sm">
      <span className="text-slate-500 shrink-0 pr-4">{label}</span>
      <span className="text-slate-800 text-right">{value}</span>
    </div>
  );
}
