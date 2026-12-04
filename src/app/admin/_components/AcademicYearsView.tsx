"use client";

import { useState } from "react";
import { Plus, Loader2, Calendar, Check, AlertCircle, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { DualDateInput } from "@/components/DualDateInput";
import { useAcademicYears, useCreateAcademicYear, useUpdateAcademicYear } from "@/hooks/useAcademicYears";
import { AcademicYearTerms } from "./AcademicYearTerms";
import { useBatches, useCreateBatch } from "@/hooks/useBatch";
import { useCourses } from "@/hooks/useCourses";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { toBsFromAd, toAdInputValue } from "@/lib/calendar-date";
import { academicYearCreationSchema, type AcademicYearCreationInput } from "@/service/academic-year/schema";

type AcademicYearFormErrors = Partial<Record<
    | "title"
    | "description"
    | "englishStartDate"
    | "englishEndDate"
    | "admissionStartDate"
    | "admissionEndDate"
    | "general",
    string
>>;

type MutationErrorWithDetails = Error & {
    details?: Array<{
        field?: string;
        message: string;
    }>;
};

export function AcademicYearsView() {
    const { user } = useAuth();
    const { data, isLoading, error, refetch } = useAcademicYears();
    const createMutation = useCreateAcademicYear();
    const updateMutation = useUpdateAcademicYear();
    const createBatchMutation = useCreateBatch();
    const { data: batchesData } = useBatches();
    const { data: courses } = useCourses();

    const [drawerOpen, setDrawerOpen] = useState(false);
    const [batchDrawerOpen, setBatchDrawerOpen] = useState(false);
    const [selectedAcademicYearForBatch, setSelectedAcademicYearForBatch] = useState<{ _id: string; title: string } | null>(null);

    // BS entry states
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [englishStartDate, setEnglishStartDate] = useState("");
    const [englishEndDate, setEnglishEndDate] = useState("");
    const [admissionStartDate, setAdmissionStartDate] = useState("");
    const [admissionEndDate, setAdmissionEndDate] = useState("");
    const [isDefault, setIsDefault] = useState(false);
    const [termType, setTermType] = useState<"FULL_YEAR" | "SEMESTER" | "TRIMESTER">("FULL_YEAR");
    const [formErrors, setFormErrors] = useState<AcademicYearFormErrors>({});
    const [batchName, setBatchName] = useState("");
    const [batchCourseId, setBatchCourseId] = useState("");
    const [batchDescription, setBatchDescription] = useState("");
    const [batchFormError, setBatchFormError] = useState("");

    const isPrincipal = user?.role === "principal";
    const academicYears = data?.data || [];
    const batches = batchesData?.batches || [];
    const batchesByAcademicYear = batches.reduce<Record<string, typeof batches>>((acc, batch) => {
        const academicYearId = typeof batch.academicYearId === "string"
            ? batch.academicYearId
            : batch.academicYearId._id;

        if (!acc[academicYearId]) {
            acc[academicYearId] = [];
        }

        acc[academicYearId].push(batch);
        return acc;
    }, {});

    const clearFieldError = (field: keyof AcademicYearFormErrors) => {
        setFormErrors((prev) => {
            if (!prev[field] && !prev.general) return prev;

            return {
                ...prev,
                [field]: undefined,
                general: undefined,
            };
        });
    };

    const mapIssuesToFormErrors = (
        issues: Array<{ field?: string; message: string }>,
    ): AcademicYearFormErrors => {
        const nextErrors: AcademicYearFormErrors = {};

        for (const issue of issues) {
            const field = issue.field as keyof AcademicYearFormErrors | undefined;

            if (field && !nextErrors[field]) {
                nextErrors[field] = issue.message;
                continue;
            }

            if (!nextErrors.general) {
                nextErrors.general = issue.message;
            }
        }

        return nextErrors;
    };

    const handleCreateSubmit = async () => {
        try {
            setFormErrors({});

            if (!title || !englishStartDate || !englishEndDate) {
                const nextErrors: AcademicYearFormErrors = {
                    title: title ? undefined : "Title is required",
                    englishStartDate: englishStartDate ? undefined : "Term start date is required",
                    englishEndDate: englishEndDate ? undefined : "Term end date is required",
                };
                setFormErrors(nextErrors);
                toast.error(nextErrors.title || nextErrors.englishStartDate || nextErrors.englishEndDate || "Please fill all required fields");
                return;
            }

            // Convert the AD mapped dates to BS manually since we picked them via DualDateInput using BS mode.
            const bsStartParts = toBsFromAd(englishStartDate);
            const bsEndParts = toBsFromAd(englishEndDate);

            if (!bsStartParts || !bsEndParts) {
                const nextErrors: AcademicYearFormErrors = {
                    general: "One or more Nepali dates could not be converted. Please check the entered dates.",
                };
                setFormErrors(nextErrors);
                toast.error(nextErrors.general);
                return;
            }

            // Ensure creation is not too far into the future/past (e.g. check year bounds if needed)
            const currentYear = new Date().getFullYear();
            const startYearAD = new Date(englishStartDate).getFullYear();
            if (Math.abs(startYearAD - currentYear) > 2) {
                const nextErrors: AcademicYearFormErrors = {
                    englishStartDate: "Academic year start date cannot be more than 2 years from the current date.",
                };
                setFormErrors(nextErrors);
                toast.error(nextErrors.englishStartDate);
                return;
            }

            if ((admissionStartDate && !admissionEndDate) || (!admissionStartDate && admissionEndDate)) {
                const nextErrors: AcademicYearFormErrors = {
                    admissionStartDate: !admissionStartDate ? "Admission open date is required when admission close date is set." : undefined,
                    admissionEndDate: !admissionEndDate ? "Admission close date is required when admission open date is set." : undefined,
                };
                setFormErrors(nextErrors);
                toast.error(nextErrors.admissionStartDate || nextErrors.admissionEndDate || "Please complete the admission period.");
                return;
            }

            const payload: AcademicYearCreationInput = {
                title,
                description,
                englishStartDate,
                englishEndDate,
                nepaliStartDate: {
                    year: bsStartParts.year,
                    month: bsStartParts.month + 1,
                    day: bsStartParts.date,
                    formatted: `${bsStartParts.year}/${String(bsStartParts.month + 1).padStart(2, '0')}/${String(bsStartParts.date).padStart(2, '0')}`
                },
                nepaliEndDate: {
                    year: bsEndParts.year,
                    month: bsEndParts.month + 1,
                    day: bsEndParts.date,
                    formatted: `${bsEndParts.year}/${String(bsEndParts.month + 1).padStart(2, '0')}/${String(bsEndParts.date).padStart(2, '0')}`
                },
                isDefault,
                termType
            };

            if (admissionStartDate && admissionEndDate) {
                payload.admissionStartDate = admissionStartDate;
                payload.admissionEndDate = admissionEndDate;

                const bsAdmStart = toBsFromAd(admissionStartDate);
                const bsAdmEnd = toBsFromAd(admissionEndDate);

                if (bsAdmStart && bsAdmEnd) {
                    payload.admissionNepaliStartDate = {
                        year: bsAdmStart.year,
                        month: bsAdmStart.month + 1,
                        day: bsAdmStart.date,
                        formatted: `${bsAdmStart.year}/${String(bsAdmStart.month + 1).padStart(2, '0')}/${String(bsAdmStart.date).padStart(2, '0')}`
                    };
                    payload.admissionNepaliEndDate = {
                        year: bsAdmEnd.year,
                        month: bsAdmEnd.month + 1,
                        day: bsAdmEnd.date,
                        formatted: `${bsAdmEnd.year}/${String(bsAdmEnd.month + 1).padStart(2, '0')}/${String(bsAdmEnd.date).padStart(2, '0')}`
                    };
                }
            }

            const clientValidation = academicYearCreationSchema.safeParse(payload);

            if (!clientValidation.success) {
                const nextErrors = mapIssuesToFormErrors(
                    clientValidation.error.issues.map((issue) => ({
                        field: issue.path.join("."),
                        message: issue.message,
                    })),
                );

                setFormErrors(nextErrors);
                toast.error(nextErrors.general || Object.values(nextErrors).find(Boolean) || "Please correct the highlighted fields.");
                return;
            }

            await createMutation.mutateAsync(payload);
            toast.success("Academic year created successfully!");
            setDrawerOpen(false);

            // Reset
            setTitle("");
            setDescription("");
            setEnglishStartDate("");
            setEnglishEndDate("");
            setAdmissionStartDate("");
            setAdmissionEndDate("");
            setIsDefault(false);
            setFormErrors({});

        } catch (e) {
            const error = e as MutationErrorWithDetails;
            const nextErrors = error.details?.length
                ? mapIssuesToFormErrors(error.details)
                : { general: error.message || "Failed to create academic year" };

            setFormErrors(nextErrors);
            toast.error(nextErrors.general || Object.values(nextErrors).find(Boolean) || "Failed to create academic year");
        }
    };

    const openBatchDrawer = (academicYear: { _id: string; title: string }) => {
        setSelectedAcademicYearForBatch(academicYear);
        setBatchName("");
        setBatchDescription("");
        setBatchFormError("");
        const defaultCourse = courses?.find((c) => c.isDefault) ?? courses?.[0];
        setBatchCourseId(defaultCourse?.id || "");
        setBatchDrawerOpen(true);
    };

    const handleToggleDefault = async (year: { _id: string; title: string; isDefault?: boolean }) => {
        try {
            await updateMutation.mutateAsync({ id: year._id, data: { isDefault: !year.isDefault } });
            toast.success(year.isDefault ? "Default unset" : `"${year.title}" set as default`);
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Failed to update academic year");
        }
    };

    const handleCreateBatch = async () => {
        if (!selectedAcademicYearForBatch) {
            return;
        }

        if (!batchName.trim()) {
            setBatchFormError("Batch name is required");
            toast.error("Batch name is required");
            return;
        }

        if (!batchCourseId) {
            setBatchFormError("Course is required");
            toast.error("Course is required");
            return;
        }

        try {
            setBatchFormError("");
            await createBatchMutation.mutateAsync({
                name: batchName.trim(),
                description: batchDescription.trim() || undefined,
                academicYearId: selectedAcademicYearForBatch._id,
                academicYear: selectedAcademicYearForBatch.title,
                courseId: batchCourseId,
                isActive: true,
            });

            toast.success("Batch created successfully!");
            setBatchDrawerOpen(false);
            setSelectedAcademicYearForBatch(null);
            setBatchName("");
            setBatchCourseId("");
            setBatchDescription("");
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to create batch";
            setBatchFormError(message);
            toast.error(message);
        }
    };

    if (!isPrincipal) {
        return (
            <div className="flex flex-col items-center justify-center py-20">
                <AlertCircle className="h-10 w-10 text-red-500 mb-4" />
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Access Denied</h2>
                <p className="text-gray-500">Only the Principal can manage Academic Years.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                        Academic Years
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Manage your school's academic calendars and admission periods (BS format).
                    </p>
                </div>

                <Button onClick={() => setDrawerOpen(true)} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Academic Year
                </Button>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {academicYears.length === 0 ? (
                        <div className="col-span-full text-center py-10 bg-white dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
                            <Calendar className="mx-auto h-12 w-12 text-gray-400 mb-2" />
                            <p className="text-gray-500">No academic years configured.</p>
                        </div>
                    ) : (
                        academicYears.map((year: any) => (
                            <Card key={year._id} className="p-5 flex flex-col gap-4">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="font-bold text-lg">{year.title}</h3>
                                        <p className="text-sm text-gray-500">{year.description}</p>
                                    </div>
                                    {year.isDefault && (
                                        <Badge variant="default" className="bg-emerald-500 text-white border-transparent">Default</Badge>
                                    )}
                                </div>

                                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                                    <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Terms</span>
                                    <AcademicYearTerms academicYearId={year._id} canManage={isPrincipal} />
                                </div>

                                <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">Batches</span>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="h-8"
                                            onClick={() => openBatchDrawer({ _id: year._id, title: year.title })}
                                        >
                                            <Plus className="h-3.5 w-3.5 mr-1" />
                                            Add Batch
                                        </Button>
                                    </div>
                                    {(batchesByAcademicYear[year._id] || []).length === 0 ? (
                                        <p className="text-xs text-gray-500">No batches created for this academic year yet.</p>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {(batchesByAcademicYear[year._id] || []).map((batch) => (
                                                <div
                                                    key={batch._id}
                                                    className="rounded-md border border-gray-200 dark:border-gray-700 px-2.5 py-1.5 text-xs bg-gray-50 dark:bg-gray-900"
                                                >
                                                    <div className="font-medium text-gray-800 dark:text-gray-100">{batch.name}</div>
                                                    {batch.description && (
                                                        <div className="text-gray-500 dark:text-gray-400 truncate max-w-[180px]">{batch.description}</div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                <div className="space-y-2 text-sm pt-4 border-t border-gray-100 dark:border-gray-800">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Status</span>
                                        <Badge variant={year.status === 'active' ? 'default' : 'secondary'}>
                                            {year.status.charAt(0).toUpperCase() + year.status.slice(1)}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">Session (BS)</span>
                                        <span className="font-medium text-right">
                                            {year.nepaliStartDate?.formatted || "-"} <br /> to <br /> {year.nepaliEndDate?.formatted || "-"}
                                        </span>
                                    </div>
                                    {year.admissionStartDate && (
                                        <div className="flex justify-between">
                                            <span className="text-gray-500">Admissions (BS)</span>
                                            <span className="font-medium text-right text-blue-600 dark:text-blue-400">
                                                {year.admissionNepaliStartDate?.formatted || "-"} <br /> to <br /> {year.admissionNepaliEndDate?.formatted || "-"}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {isPrincipal && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 gap-1.5"
                                        disabled={updateMutation.isPending}
                                        onClick={() => handleToggleDefault(year)}
                                    >
                                        <Star className="h-3.5 w-3.5" />
                                        {year.isDefault ? "Unset default" : "Set as default"}
                                    </Button>
                                )}
                            </Card>
                        ))
                    )}
                </div>
            )}

            {/* Creation Drawer */}
            <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto p-6 sm:p-8">
                    <SheetHeader className="px-0 pt-0 pb-2">
                        <SheetTitle>New Academic Year</SheetTitle>
                        <SheetDescription>Set up a new academic calendar period. Dates will be entered in BS and synced automatically.</SheetDescription>
                    </SheetHeader>
                    <div className="mt-4 space-y-6 pb-20">
                        {formErrors.general && (
                            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                                {formErrors.general}
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label>Title (e.g. 2081-2082) *</Label>
                            <Input
                                placeholder="YYYY-YYYY"
                                value={title}
                                onChange={e => {
                                    setTitle(e.target.value);
                                    clearFieldError("title");
                                }}
                            />
                            {formErrors.title && <p className="text-xs text-red-500">{formErrors.title}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea
                                placeholder="Optional details about this academic year..."
                                value={description}
                                onChange={e => {
                                    setDescription(e.target.value);
                                    clearFieldError("description");
                                }}
                            />
                            {formErrors.description && <p className="text-xs text-red-500">{formErrors.description}</p>}
                        </div>

                        <div className="pt-4 border-t">
                            <h3 className="font-semibold text-sm mb-4">Academic Term Dates *</h3>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Term Start (BS)</Label>
                                    <DualDateInput
                                        value={englishStartDate}
                                        onChange={(value) => {
                                            setEnglishStartDate(value);
                                            clearFieldError("englishStartDate");
                                        }}
                                        defaultMode="BS"
                                    />
                                    {formErrors.englishStartDate && <p className="text-xs text-red-500">{formErrors.englishStartDate}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label>Term End (BS)</Label>
                                    <DualDateInput
                                        value={englishEndDate}
                                        onChange={(value) => {
                                            setEnglishEndDate(value);
                                            clearFieldError("englishEndDate");
                                        }}
                                        defaultMode="BS"
                                    />
                                    {formErrors.englishEndDate && <p className="text-xs text-red-500">{formErrors.englishEndDate}</p>}
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t">
                            <h3 className="font-semibold text-sm mb-4">Admission Period (Optional)</h3>
                            <div className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Admissions Open (BS)</Label>
                                    <DualDateInput
                                        value={admissionStartDate}
                                        onChange={(value) => {
                                            setAdmissionStartDate(value);
                                            clearFieldError("admissionStartDate");
                                        }}
                                        defaultMode="BS"
                                    />
                                    {formErrors.admissionStartDate && <p className="text-xs text-red-500">{formErrors.admissionStartDate}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label>Admissions Close (BS)</Label>
                                    <DualDateInput
                                        value={admissionEndDate}
                                        onChange={(value) => {
                                            setAdmissionEndDate(value);
                                            clearFieldError("admissionEndDate");
                                        }}
                                        defaultMode="BS"
                                    />
                                    {formErrors.admissionEndDate && <p className="text-xs text-red-500">{formErrors.admissionEndDate}</p>}
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t space-y-2">
                            <Label>Term structure</Label>
                            <Select value={termType} onValueChange={(v) => setTermType(v as typeof termType)}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="FULL_YEAR">Annual — one term</SelectItem>
                                    <SelectItem value="SEMESTER">Semester — two terms</SelectItem>
                                    <SelectItem value="TRIMESTER">Trimester — three terms</SelectItem>
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-gray-500">
                                Terms are generated once from this and split the year evenly. Fixed after
                                creation, because every enrolment in the year belongs to one of them.
                            </p>
                        </div>

                        <div className="pt-4 border-t flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label>Set as Default</Label>
                                <p className="text-xs text-gray-500 text-muted-foreground">Make this the active context widely in the system.</p>
                            </div>
                            <Switch checked={isDefault} onCheckedChange={setIsDefault} />
                        </div>

                        <div className="pt-6">
                            <Button
                                onClick={handleCreateSubmit}
                                className="w-full"
                                disabled={createMutation.isPending}
                            >
                                {createMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                                Save Academic Year
                            </Button>
                        </div>
                    </div>
                </SheetContent>
            </Sheet>

            <Sheet open={batchDrawerOpen} onOpenChange={setBatchDrawerOpen}>
                <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto p-6 sm:p-8">
                    <SheetHeader className="px-0 pt-0 pb-2">
                        <SheetTitle>New Batch</SheetTitle>
                        <SheetDescription>
                            {selectedAcademicYearForBatch
                                ? `Create a new batch for ${selectedAcademicYearForBatch.title}.`
                                : "Create a new batch for an academic year."}
                        </SheetDescription>
                    </SheetHeader>

                    <div className="mt-4 space-y-5 pb-20">
                        {batchFormError && (
                            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                                {batchFormError}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Academic Year</Label>
                            <Input value={selectedAcademicYearForBatch?.title || ""} readOnly />
                        </div>

                        <div className="space-y-2">
                            <Label>Batch Name *</Label>
                            <Input
                                placeholder="e.g. BIT 2081 Batch"
                                value={batchName}
                                onChange={(e) => {
                                    setBatchName(e.target.value);
                                    setBatchFormError("");
                                }}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label>Course *</Label>
                            <Select
                                value={batchCourseId}
                                onValueChange={(value) => {
                                    setBatchCourseId(value);
                                    setBatchFormError("");
                                }}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a course" />
                                </SelectTrigger>
                                <SelectContent>
                                    {(courses ?? []).map((course) => (
                                        <SelectItem key={course.id} value={course.id}>
                                            {course.title}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Textarea
                                placeholder="Optional details about this batch..."
                                value={batchDescription}
                                onChange={(e) => setBatchDescription(e.target.value)}
                            />
                        </div>

                        <Button
                            onClick={handleCreateBatch}
                            className="w-full"
                            disabled={createBatchMutation.isPending || !selectedAcademicYearForBatch}
                        >
                            {createBatchMutation.isPending ? <Loader2 className="animate-spin h-4 w-4 mr-2" /> : <Check className="h-4 w-4 mr-2" />}
                            Save Batch
                        </Button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}
